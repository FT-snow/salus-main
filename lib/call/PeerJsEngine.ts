import Peer from 'peerjs';
import type { CallEngine, EngineEvents } from './CallEngine';

export class PeerJsEngine implements CallEngine {
  private peer: Peer | null = null;
  private call: ReturnType<Peer['call']> | null = null;
  private conn: ReturnType<Peer['connect']> | null = null;
  private pc: RTCPeerConnection | null = null;
  private local: MediaStream | null = null;
  private connectedEmitted = false;
  private isReconnecting = false;
  private mediaRetryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private myId: string,
    private otherId: string,
    private events: EngineEvents = {},
  ) {}

  private createPeer(): Peer {
    return new Peer(this.myId, {
      config: {
        iceServers: this.resolveIceServers(),
      },
    });
  }

  private resolveIceServers(): RTCIceServer[] {
    const servers: RTCIceServer[] = [];

    const fromJson = this.parseIceServersFromEnv(
      process.env.NEXT_PUBLIC_WEBRTC_ICE_SERVERS,
    );
    if (fromJson.length > 0) {
      servers.push(...fromJson);
    }

    const turnUrlsRaw = process.env.NEXT_PUBLIC_WEBRTC_TURN_URL;
    const turnUsername = process.env.NEXT_PUBLIC_WEBRTC_TURN_USERNAME;
    const turnCredential = process.env.NEXT_PUBLIC_WEBRTC_TURN_CREDENTIAL;
    if (turnUrlsRaw && turnUsername && turnCredential) {
      const urls = turnUrlsRaw
        .split(',')
        .map((value) => value.trim())
        .filter((value) => value.length > 0);

      if (urls.length > 0) {
        servers.push({
          urls: urls.length === 1 ? urls[0] : urls,
          username: turnUsername,
          credential: turnCredential,
        });
      }
    }

    if (servers.length === 0) {
      servers.push({ urls: 'stun:stun.l.google.com:19302' });
    }

    return servers;
  }

  private parseIceServersFromEnv(raw: string | undefined): RTCIceServer[] {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((server) => this.isValidIceServer(server));
    } catch {
      this.events.onError?.(
        'Invalid NEXT_PUBLIC_WEBRTC_ICE_SERVERS JSON. Falling back to default ICE.',
      );
      return [];
    }
  }

  private isValidIceServer(server: unknown): server is RTCIceServer {
    if (!server || typeof server !== 'object') return false;
    const candidate = server as Partial<RTCIceServer>;

    if (typeof candidate.urls === 'string') {
      return candidate.urls.trim().length > 0;
    }

    if (Array.isArray(candidate.urls)) {
      return candidate.urls.some(
        (url) => typeof url === 'string' && url.trim().length > 0,
      );
    }

    return false;
  }

  async start(audioOnly = false): Promise<MediaStream> {
    if (this.peer && !this.peer.destroyed && this.local) {
      return this.local;
    }

    this.ensureSecureContextOrThrow();
    this.connectedEmitted = false;

    this.peer = this.createPeer();

    try {
      this.local = await this.acquireLocalStream(audioOnly);
    } catch (e: any) {
      this.events.onError?.(this.formatGetUserMediaError(e));
      throw e;
    }

    await new Promise<void>((resolve, reject) => {
      if (!this.peer) return reject(new Error('Peer not created'));
      this.peer.on('open', () => resolve());
      this.peer.on('error', (e) => {
        this.events.onError?.(e.message);
        reject(e);
      });
    });

    this.peer.on('error', (e) => {
      this.events.onError?.(e.message);
      if (e.type === 'peer-unavailable') this.retryUnansweredCall();
    });

    this.setupDataChannelHandlers();
    this.setupIncomingCallHandlers();

    if (this.shouldInitiate()) {
      this.startOutgoingCall();
    }

    return this.local;
  }

  async reconnect(audioOnly = false): Promise<MediaStream> {
    if (this.isReconnecting) {
      if (this.local) return this.local;
      throw new Error('Reconnect already in progress');
    }

    this.isReconnecting = true;
    try {
      this.close();
      await new Promise((resolve) => setTimeout(resolve, 160));
      return await this.start(audioOnly);
    } finally {
      this.isReconnecting = false;
    }
  }

  private shouldInitiate(): boolean {
    return this.myId.localeCompare(this.otherId) < 0;
  }

  private setupDataChannelHandlers(): void {
    if (!this.peer) return;

    this.peer.on('connection', (incoming) => {
      this.bindDataConnection(incoming);
    });

    if (this.shouldInitiate()) {
      const outgoing = this.peer.connect(this.otherId);
      this.bindDataConnection(outgoing);
    }
  }

  private bindDataConnection(conn: ReturnType<Peer['connect']>): void {
    if (this.conn && this.conn !== conn) {
      try {
        conn.close();
      } catch {}
      return;
    }

    this.conn = conn;

    conn.on('open', () => {
      this.emitConnected();
    });

    conn.on('data', (d) => {
      this.events.onData?.(String(d));
    });

    conn.on('close', () => {
      if (this.conn === conn) {
        this.conn = null;
      }
    });

    conn.on('error', (e) => {
      this.events.onError?.(e.message);
    });
  }

  private setupIncomingCallHandlers(): void {
    if (!this.peer) return;

    this.peer.on('call', (incoming) => {
      if (!this.local) {
        try {
          incoming.close();
        } catch {}
        return;
      }

      if (this.call && this.call !== incoming) {
        try {
          incoming.close();
        } catch {}
        return;
      }

      incoming.answer(this.local);
      this.bindMediaCall(incoming);
    });
  }

  private startOutgoingCall(): void {
    if (!this.peer || !this.local || this.peer.destroyed) return;
    if (this.call) return;

    try {
      const outgoing = this.peer.call(this.otherId, this.local);
      this.bindMediaCall(outgoing);
    } catch (e: any) {
      this.events.onError?.(e?.message ?? 'Failed to start call');
      this.scheduleMediaRetry();
    }
  }

  private bindMediaCall(call: ReturnType<Peer['call']>): void {
    if (this.call && this.call !== call) {
      try {
        this.call.close();
      } catch {}
    }

    this.call = call;
    this.pc =
      ((call as any)?.peerConnection as RTCPeerConnection | null) ?? this.pc;

    call.on('stream', (remote) => {
      this.pc =
        ((call as any)?.peerConnection as RTCPeerConnection | null) ?? this.pc;
      this.clearMediaRetryTimer();
      this.emitConnected();
      this.events.onRemoteStream?.(remote);
    });

    call.on('error', (e) => {
      this.events.onError?.(e.message);
      if (this.call === call) {
        this.call = null;
        this.pc = null;
      }
      this.scheduleMediaRetry();
    });

    call.on('close', () => {
      if (this.call === call) {
        this.call = null;
        this.pc = null;
      }
      this.scheduleMediaRetry();
    });
  }

  private clearMediaRetryTimer(): void {
    if (!this.mediaRetryTimer) return;
    clearTimeout(this.mediaRetryTimer);
    this.mediaRetryTimer = null;
  }

  private scheduleMediaRetry(): void {
    if (!this.shouldInitiate()) return;
    if (!this.peer || this.peer.destroyed || !this.local || this.call) return;
    if (this.mediaRetryTimer) return;

    this.mediaRetryTimer = setTimeout(() => {
      this.mediaRetryTimer = null;
      this.startOutgoingCall();
    }, 1200);
  }

  // The other person was not there yet. PeerJS leaves the unanswered call
  // half-open without a close event, which would block every later attempt.
  private retryUnansweredCall(): void {
    if (!this.call || this.call.open) return;
    try {
      this.call.close();
    } catch {}
    this.call = null;
    this.pc = null;
    this.scheduleMediaRetry();
  }

  private emitConnected(): void {
    if (this.connectedEmitted) return;
    this.connectedEmitted = true;
    this.events.onConnected?.();
  }

  private async acquireLocalStream(audioOnly: boolean): Promise<MediaStream> {
    const constraints: MediaStreamConstraints = {
      audio: {
        channelCount: 1,
        noiseSuppression: true,
        echoCancellation: true,
      },
      video: audioOnly
        ? false
        : {
            width: { ideal: 426, max: 640 },
            height: { ideal: 240, max: 360 },
            frameRate: { ideal: 12, max: 15 },
          },
    };

    return await navigator.mediaDevices.getUserMedia(constraints);
  }

  private getActivePeerConnection(): RTCPeerConnection | null {
    const fromCall =
      ((this.call as any)?.peerConnection as RTCPeerConnection | null) ?? null;
    if (fromCall) {
      this.pc = fromCall;
      return fromCall;
    }
    return this.pc;
  }

  private findVideoSender(pc: RTCPeerConnection): RTCRtpSender | null {
    for (const sender of pc.getSenders()) {
      if (sender.track?.kind === 'video') {
        return sender;
      }
    }

    for (const transceiver of pc.getTransceivers()) {
      const sender = transceiver.sender;
      const senderKind = sender.track?.kind;
      const receiverKind = transceiver.receiver?.track?.kind;
      if (senderKind === 'video' || receiverKind === 'video') {
        return sender;
      }
    }

    return null;
  }

  private isTogglingVideo = false;
  private lastToggleTime = 0;

  async toggleVideo(enable?: boolean): Promise<void> {
    if (!this.local) return;

    // Debounce: prevent rapid toggling
    const now = Date.now();
    if (this.isTogglingVideo || now - this.lastToggleTime < 500) {
      return;
    }
    this.isTogglingVideo = true;
    this.lastToggleTime = now;

    try {
      const hasVideo = this.local
        .getVideoTracks()
        .some((track) => track.readyState === 'live');
      const shouldEnable = enable ?? !hasVideo;
      const pc = this.getActivePeerConnection();

      // Disable video
      if (!shouldEnable) {
        const currentVideoTracks = this.local.getVideoTracks();

        const videoSender = pc ? this.findVideoSender(pc) : null;
        if (videoSender) {
          try {
            await videoSender.replaceTrack(null);
          } catch {}
        }

        for (const t of currentVideoTracks) {
          try {
            t.stop();
          } catch {}
          try {
            this.local.removeTrack(t);
          } catch {}
        }

        return;
      }

      // Enable video
      try {
        // Clean up any existing tracks first
        const existingVideoTracks = this.local.getVideoTracks();
        for (const t of existingVideoTracks) {
          try {
            t.stop();
          } catch {}
          try {
            this.local.removeTrack(t);
          } catch {}
        }

        // Request new camera with timeout
        const camPromise = navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 426, max: 640 },
            height: { ideal: 240, max: 360 },
            frameRate: { ideal: 12, max: 15 },
          },
          audio: false,
        });

        const timeoutPromise = new Promise<MediaStream>((_, reject) =>
          setTimeout(() => reject(new Error('Camera timeout')), 10000),
        );

        const cam = await Promise.race([camPromise, timeoutPromise]);
        const camTrack = cam.getVideoTracks()[0];
        if (!camTrack) {
          throw new Error('No video track available');
        }

        // Update local stream
        this.local.addTrack(camTrack);

        // Attach to RTCPeerConnection
        if (pc) {
          const sender = this.findVideoSender(pc);
          if (sender) {
            await sender.replaceTrack(camTrack);
          } else {
            pc.addTrack(camTrack, this.local);
          }
        } else if (this.shouldInitiate()) {
          this.startOutgoingCall();
        }
      } catch (e: any) {
        this.events.onError?.(
          e?.name === 'NotAllowedError'
            ? 'Camera permission denied'
            : (e?.message ?? 'Failed to enable camera'),
        );
        throw e;
      }
    } finally {
      this.isTogglingVideo = false;
    }
  }

  setMuted(muted: boolean): void {
    if (!this.local) return;
    for (const t of this.local.getAudioTracks()) t.enabled = !muted;
  }

  send(text: string): void {
    this.conn?.send(text);
  }

  async getStats(): Promise<RTCStatsReport | null> {
    const pc = this.getActivePeerConnection();
    return pc ? await pc.getStats() : null;
  }

  close(): void {
    this.clearMediaRetryTimer();

    const localTracks = this.local?.getTracks() ?? [];
    for (const track of localTracks) {
      try {
        track.stop();
      } catch {}
    }

    try {
      this.call?.close();
    } catch {}
    try {
      this.conn?.close();
    } catch {}
    try {
      this.peer?.destroy();
    } catch {}

    this.call = null;
    this.conn = null;
    this.peer = null;
    this.pc = null;
    this.local = null;
    this.connectedEmitted = false;
  }

  // Expose RTCPeerConnection safely for read-only access (e.g., stats)
  public getPeerConnection(): RTCPeerConnection | null {
    return this.pc;
  }

  private ensureSecureContextOrThrow(): void {
    if (typeof window === 'undefined') return;
    const host = window.location.hostname;
    const isLocal =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.localhost');
    const secure = window.isSecureContext || isLocal;
    if (!secure) {
      const msg =
        'Camera/mic access requires HTTPS or http://localhost. Open this page over HTTPS.';
      this.events.onError?.(msg);
      throw new Error(msg);
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      const msg =
        'Camera/mic not available: navigator.mediaDevices.getUserMedia is undefined in this context.';
      this.events.onError?.(msg);
      throw new Error(msg);
    }
  }

  private formatGetUserMediaError(err: any): string {
    const name: string = err?.name ?? 'Error';
    switch (name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return 'Permission denied. Please allow camera and microphone access in your browser settings.';
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return 'No camera or microphone found. Connect a device and try again.';
      case 'OverconstrainedError':
      case 'ConstraintNotSatisfiedError':
        return 'Requested media constraints are not supported by your device.';
      case 'SecurityError':
        return 'Access blocked by browser security policy. Use HTTPS or http://localhost.';
      default:
        return err?.message ?? 'Failed to access camera/microphone.';
    }
  }
}
