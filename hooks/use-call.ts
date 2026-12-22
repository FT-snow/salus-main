import { useCallback, useEffect, useRef, useState } from 'react';
import { PeerJsEngine } from '@/lib/call/PeerJsEngine';

type Role = 'patient' | 'doctor';
type Phase = 'starting' | 'ready' | 'error' | 'off';
export type CallError = 'permission' | 'device' | 'taken' | 'generic';

type Options = {
  sessionId: string;
  role: Role;
  enabled: boolean;
  onStarted: () => void;
};

const QUALITY_INTERVAL_MS = 3000;
const WEAK_RTT_MS = 350;
const WEAK_LOSS_PERCENT = 5;

function classifyError(error: unknown): CallError {
  const { name = '', type = '' } = (error ?? {}) as {
    name?: string;
    type?: string;
  };
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'permission';
  if (
    name === 'NotFoundError' ||
    name === 'NotReadableError' ||
    name === 'OverconstrainedError'
  )
    return 'device';
  if (type === 'unavailable-id') return 'taken';
  return 'generic';
}

function isTransient(message: string): boolean {
  return /could not connect|unavailable|network/i.test(message);
}

function isLive(track: MediaStreamTrack) {
  return track.readyState === 'live';
}

export function useCall({ sessionId, role, enabled, onStarted }: Options) {
  const [phase, setPhase] = useState<Phase>('starting');
  const [error, setError] = useState<CallError | null>(null);
  const [connected, setConnected] = useState(false);
  const [weak, setWeak] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [playPaused, setPlayPaused] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const engineRef = useRef<PeerJsEngine | null>(null);
  const runRef = useRef(0);
  const audioOnlyRef = useRef(false);
  const mutedRef = useRef(false);
  const onStartedRef = useRef(onStarted);
  onStartedRef.current = onStarted;

  const clearRemote = useCallback(() => {
    setConnected(false);
    setWeak(false);
    setHasRemoteVideo(false);
    setRemoteStream(null);
  }, []);

  const play = useCallback(async (video: HTMLVideoElement | null) => {
    if (!video?.srcObject) return;
    try {
      await video.play();
      setPlayPaused(false);
    } catch (e) {
      // AbortError only means a newer stream replaced this one.
      if ((e as Error)?.name === 'NotAllowedError') setPlayPaused(true);
    }
  }, []);

  const closeEngine = useCallback(() => {
    runRef.current += 1;
    engineRef.current?.close();
    engineRef.current = null;
    setLocalStream(null);
    setCameraOn(false);
    setPlayPaused(false);
    clearRemote();
  }, [clearRemote]);

  const start = useCallback(
    async (audioOnly: boolean) => {
      const hadEngine = engineRef.current !== null;
      closeEngine();
      const run = runRef.current;
      const isCurrent = () => runRef.current === run;

      audioOnlyRef.current = audioOnly;
      setPhase('starting');
      setError(null);
      setCameraFailed(false);

      if (hadEngine) {
        // Gives the signalling server time to release this id.
        await new Promise((resolve) => setTimeout(resolve, 160));
        if (!isCurrent()) return;
      }

      const handleRemote = (remote: MediaStream) => {
        if (!isCurrent()) return;
        const sync = () => {
          if (!isCurrent()) return;
          setHasRemoteVideo(
            remote.getVideoTracks().some((v) => isLive(v) && !v.muted),
          );
          if (!remote.getTracks().some(isLive)) clearRemote();
        };
        for (const track of remote.getTracks()) track.onended = sync;
        for (const track of remote.getVideoTracks()) {
          track.onmute = sync;
          track.onunmute = sync;
        }
        setRemoteStream(remote);
        setConnected(true);
        sync();
      };

      const other = role === 'patient' ? 'doctor' : 'patient';
      const engine = new PeerJsEngine(
        `${role}-${sessionId}`,
        `${other}-${sessionId}`,
        {
          onConnected: () => {
            if (isCurrent()) setConnected(true);
          },
          onRemoteStream: handleRemote,
          onError: (message) => {
            if (isCurrent() && isTransient(message ?? '')) clearRemote();
          },
        },
      );
      engineRef.current = engine;

      try {
        const local = await engine.start(audioOnly);
        if (!isCurrent()) {
          engine.close();
          return;
        }
        engine.setMuted(mutedRef.current);
        setLocalStream(local);
        setCameraOn(local.getVideoTracks().some(isLive));
        setPhase('ready');
        onStartedRef.current();
      } catch (e) {
        engine.close();
        if (!isCurrent()) return;
        engineRef.current = null;
        setError(classifyError(e));
        setPhase('error');
      }
    },
    [clearRemote, closeEngine, role, sessionId],
  );

  const stop = useCallback(() => {
    closeEngine();
    setError(null);
    setPhase('off');
  }, [closeEngine]);

  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => void start(false), 0);
    return () => {
      clearTimeout(timer);
      closeEngine();
    };
  }, [enabled, start, closeEngine]);

  useEffect(() => {
    const video = localVideoRef.current;
    if (!video) return;
    video.srcObject = localStream;
    void play(video);
  }, [localStream, play]);

  useEffect(() => {
    const video = remoteVideoRef.current;
    if (!video) return;
    video.srcObject = remoteStream;
    void play(video);
  }, [remoteStream, play]);

  useEffect(() => {
    if (phase !== 'ready' || connected) return;
    const retry = () => void start(audioOnlyRef.current);
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [phase, connected, start]);

  useEffect(() => {
    if (!connected) return;
    let last = { lost: 0, received: 0 };
    let sawPeer = false;

    const timer = setInterval(async () => {
      const engine = engineRef.current;
      const pc = engine?.getPeerConnection();
      if (pc) sawPeer = true;
      if (
        (sawPeer && !pc) ||
        pc?.connectionState === 'failed' ||
        pc?.connectionState === 'closed'
      ) {
        clearRemote();
        return;
      }

      let rtt = 0;
      let lost = 0;
      let received = 0;
      try {
        const report = await engine?.getStats();
        report?.forEach((s) => {
          if (s.type === 'candidate-pair' && s.nominated) {
            rtt = Math.max(rtt, (s.currentRoundTripTime ?? 0) * 1000);
          }
          if (s.type === 'inbound-rtp') {
            lost += s.packetsLost ?? 0;
            received += s.packetsReceived ?? 0;
          }
        });
      } catch {
        return;
      }
      const lostNow = Math.max(0, lost - last.lost);
      const total = lostNow + Math.max(0, received - last.received);
      const lossPercent = total > 0 ? (lostNow / total) * 100 : 0;
      last = { lost, received };
      setWeak(
        pc?.connectionState === 'disconnected' ||
          rtt > WEAK_RTT_MS ||
          lossPercent > WEAK_LOSS_PERCENT,
      );
    }, QUALITY_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [connected, clearRemote]);

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    engineRef.current?.setMuted(mutedRef.current);
    setMuted(mutedRef.current);
  }, []);

  const setCamera = useCallback(
    async (on: boolean) => {
      const engine = engineRef.current;
      if (!engine || cameraBusy) return;
      setCameraFailed(false);
      if (on && audioOnlyRef.current) {
        // The call was set up without a picture, so it has to be set up again.
        await start(false);
        return;
      }
      setCameraBusy(true);
      try {
        await engine.toggleVideo(on);
        setCameraOn(localStream?.getVideoTracks().some(isLive) ?? false);
        if (on) void play(localVideoRef.current);
      } catch {
        setCameraFailed(true);
      } finally {
        setCameraBusy(false);
      }
    },
    [cameraBusy, localStream, play, start],
  );

  // A reconnect must not switch on a camera the person had switched off.
  const reconnect = useCallback(
    () => start(phase === 'ready' ? !cameraOn : audioOnlyRef.current),
    [cameraOn, phase, start],
  );

  const resumePlayback = useCallback(() => {
    void play(localVideoRef.current);
    void play(remoteVideoRef.current);
  }, [play]);

  return {
    phase,
    error,
    connected,
    weak,
    muted,
    cameraOn,
    cameraBusy,
    cameraFailed,
    playPaused,
    localStream,
    remoteStream,
    hasRemoteVideo,
    localVideoRef,
    remoteVideoRef,
    start,
    stop,
    reconnect,
    toggleMute,
    setCamera,
    resumePlayback,
  };
}
