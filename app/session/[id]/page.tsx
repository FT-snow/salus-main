'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { TuiFallbackDialog } from '@/components/TuiFallbackDialog';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLanguage } from '@/components/LanguageProvider';
import { PeerJsEngine } from '@/lib/call/PeerJsEngine';
import { authClient } from '@/lib/auth-client';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { NotesPanel } from '@/components/NotesPanel';
import { MicActivity } from '@/components/MicActivity';
import { AnimatedContainer } from '@/components/animations/AnimatedContainer';
import {
  StaggerContainer,
  StaggerItem,
  itemVariants,
} from '@/components/animations/StaggerContainer';
import { MessageAnimation } from '@/components/animations/MessageAnimation';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  MessageSquare,
  Terminal,
  UserCircle2,
  Stethoscope,
  Send,
  RefreshCw,
  House,
} from 'lucide-react';
import { LANGUAGE_LABELS, LANGUAGE_NAMES_EN } from '@/lib/i18n';

type Role = 'patient' | 'doctor';

export default function SessionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, lang } = useLanguage();
  const sessionId = useMemo(
    () => (Array.isArray(params?.id) ? params.id[0] : params?.id) ?? '',
    [params],
  );

  const { data: authSession, isPending: authPending } = authClient.useSession();
  const roleFromQuery = useMemo<Role | null>(() => {
    const value = searchParams.get('role');
    return value === 'doctor' || value === 'patient' ? value : null;
  }, [searchParams]);
  const referrerRole = useMemo<Role>(() => {
    const ref = typeof document !== 'undefined' ? document.referrer || '' : '';
    return ref.includes('/doctor') ? 'doctor' : 'patient';
  }, []);
  const role = useMemo<Role>(
    () =>
      roleFromQuery
        ? roleFromQuery
        : authPending
          ? referrerRole
          : authSession?.user
            ? 'doctor'
            : 'patient',
    [roleFromQuery, authPending, authSession, referrerRole],
  );
  const roleReady = roleFromQuery ? true : !authPending;

  const [ready, setReady] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [reconnectBusy, setReconnectBusy] = useState(false);
  const [showTui, setShowTui] = useState(false);
  const [hasRemote, setHasRemote] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [localPlaybackBlocked, setLocalPlaybackBlocked] = useState(false);
  const [remotePlaybackBlocked, setRemotePlaybackBlocked] = useState(false);

  const remoteLanguageCode = useMemo(
    () => (searchParams.get('lang') || 'en').toLowerCase(),
    [searchParams],
  );
  const remoteLanguageName =
    LANGUAGE_LABELS[remoteLanguageCode as keyof typeof LANGUAGE_LABELS] ||
    LANGUAGE_NAMES_EN[remoteLanguageCode as keyof typeof LANGUAGE_NAMES_EN] ||
    remoteLanguageCode.toUpperCase();

  const serverMessages = useQuery(
    api.index.listMessages,
    sessionId ? { sessionId } : 'skip',
  );
  const sendServerMessage = useMutation(api.index.sendMessage);
  const setStatus = useMutation(api.index.setSessionStatus);

  const hasPatientMessages = useMemo(
    () => (serverMessages ?? []).some((m) => m.sender === 'patient'),
    [serverMessages],
  );

  const doctorDisplayName = 'dr anchal singh';
  const patientDisplayName = 'Prakhar';
  const displayLanguageName =
    LANGUAGE_LABELS[lang as keyof typeof LANGUAGE_LABELS] ||
    LANGUAGE_NAMES_EN[lang as keyof typeof LANGUAGE_NAMES_EN] ||
    lang.toUpperCase();
  const remoteParticipantLabel =
    role === 'doctor' ? patientDisplayName : doctorDisplayName;
  const showChatOnlyOverlay =
    role === 'doctor' && hasPatientMessages && ready && !error && !hasRemote;
  const showConnectingOverlay = !error && !ready && !hasRemote;
  const showRemoteCameraOffOverlay =
    ready && !error && !hasRemote && !!remoteStream && !showChatOnlyOverlay;
  const showWaitingOverlay =
    ready &&
    !error &&
    !hasRemote &&
    !remoteStream &&
    !showRemoteCameraOffOverlay &&
    !showChatOnlyOverlay;
  const showPlaybackBlockedOverlay =
    localPlaybackBlocked || remotePlaybackBlocked;
  const roleBadgeText =
    role === 'doctor' ? doctorDisplayName : patientDisplayName;
  const primaryControlButtonClass =
    'rounded-lg px-6 text-base font-semibold tracking-tight salus-neon-pulse-btn salus-session-control-hover';
  const outlineControlButtonClass =
    'rounded-lg border-primary/45 bg-background/80 px-6 text-base font-semibold text-foreground salus-neon-outline-btn salus-session-control-hover';
  const destructiveControlButtonClass =
    'rounded-lg px-6 text-base font-semibold tracking-tight salus-neon-danger-btn salus-session-control-hover';

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteStreamClearTimerRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const engineRef = useRef<PeerJsEngine | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);

  function clearRemoteStreamTimer() {
    if (!remoteStreamClearTimerRef.current) return;
    clearTimeout(remoteStreamClearTimerRef.current);
    remoteStreamClearTimerRef.current = null;
  }

  function scheduleRemoteStreamClear() {
    clearRemoteStreamTimer();
    remoteStreamClearTimerRef.current = setTimeout(() => {
      const currentRemote = remoteVideoRef.current
        ?.srcObject as MediaStream | null;
      const hasLiveTrack =
        currentRemote
          ?.getTracks()
          .some((track) => track.readyState === 'live') ?? false;
      if (hasLiveTrack) return;

      setHasRemote(false);
      setRemoteStream(null);
      setRemotePlaybackBlocked(false);
      const remoteVideo = remoteVideoRef.current;
      if (remoteVideo) {
        remoteVideo.srcObject = null;
      }
    }, 1200);
  }

  async function attachLocalPreview(local: MediaStream) {
    const v = localVideoRef.current;
    if (!v) return;
    v.srcObject = null;
    v.srcObject = local;
    v.muted = true;
    try {
      await v.play();
      setLocalPlaybackBlocked(false);
    } catch (playError) {
      setLocalPlaybackBlocked(true);
      console.warn('Local video playback failed:', playError);
    }
  }

  async function attachRemotePreview(remote: MediaStream) {
    const v = remoteVideoRef.current;
    if (!v) return;
    if (v.srcObject !== remote) {
      v.srcObject = null;
      v.srcObject = remote;
    }

    try {
      await v.play();
      setRemotePlaybackBlocked(false);
    } catch (playError) {
      setRemotePlaybackBlocked(true);
      console.warn('Remote video playback failed:', playError);
    }
  }

  async function resumeMediaPlayback() {
    const localEl = localVideoRef.current;
    const remoteEl = remoteVideoRef.current;

    if (localEl) {
      try {
        await localEl.play();
        setLocalPlaybackBlocked(false);
      } catch {}
    }

    if (remoteEl) {
      try {
        await remoteEl.play();
        setRemotePlaybackBlocked(false);
      } catch {}
    }
  }

  async function reconnectCall() {
    if (reconnectBusy) return;
    setReconnectBusy(true);
    setError(null);
    setIsConnected(false);
    setHasRemote(false);
    setRemoteStream(null);
    setLocalPlaybackBlocked(false);
    setRemotePlaybackBlocked(false);
    clearRemoteStreamTimer();

    try {
      if (!engineRef.current) throw new Error(t('session.callEngineNotReady'));
      const local = await engineRef.current.reconnect(false);
      await attachLocalPreview(local);
      setVideoOn(
        local.getVideoTracks().some((track) => track.readyState === 'live'),
      );
      pcRef.current = engineRef.current.getPeerConnection();
      setReady(true);
    } catch (e: any) {
      setError(e?.message ?? t('session.reconnectFailed'));
    } finally {
      setReconnectBusy(false);
    }
  }

  useEffect(() => {
    if (!sessionId || !roleReady) return;

    const myId = `${role}-${sessionId}`;
    const otherId = `${role === 'patient' ? 'doctor' : 'patient'}-${sessionId}`;

    const engine = new PeerJsEngine(myId, otherId, {
      onConnected: () => {
        setIsConnected(true);
        setError(null);
      },
      onRemoteStream: (remote) => {
        clearRemoteStreamTimer();
        setRemoteStream(remote);

        const syncRemoteState = () => {
          const hasLiveVideo = remote
            .getVideoTracks()
            .some((track) => track.readyState === 'live' && !track.muted);
          setHasRemote(hasLiveVideo);
          if (hasLiveVideo) {
            clearRemoteStreamTimer();
          }

          if (!hasLiveVideo) {
            const hasAnyLiveTrack = remote
              .getTracks()
              .some((track) => track.readyState === 'live');
            if (!hasAnyLiveTrack) {
              scheduleRemoteStreamClear();
            }
          }
        };

        for (const track of remote.getTracks()) {
          track.onended = syncRemoteState;
        }
        for (const track of remote.getVideoTracks()) {
          track.onmute = syncRemoteState;
          track.onunmute = () => {
            clearRemoteStreamTimer();
            setHasRemote(true);
            setError(null);
          };
        }

        void attachRemotePreview(remote);

        syncRemoteState();
        setIsConnected(true);
        setError(null);
      },
      onData: () => {},
      onError: (msg) => {
        const m = (msg || '').toLowerCase();
        const isTransient =
          m.includes('could not connect') ||
          m.includes('peer-unavailable') ||
          m.includes('not found') ||
          m.includes('unavailable') ||
          m.includes('ice') ||
          m.includes('network');
        if (isTransient) {
          setError(null);
          setIsConnected(false);
          setHasRemote(false);
          scheduleRemoteStreamClear();
          setReady(true);
          return;
        }
        setError(msg);
      },
    });
    engineRef.current = engine;

    engine
      .start()
      .then(async (local) => {
        await attachLocalPreview(local);

        setVideoOn(
          local.getVideoTracks().some((track) => track.readyState === 'live'),
        );
        pcRef.current = engine.getPeerConnection();
        setReady(true);
        if (sessionId) {
          try {
            await setStatus({ sessionId, status: 'in_call' });
          } catch {}
        }
      })
      .catch((e) => setError(e?.message ?? t('session.failedStart')));

    return () => {
      clearRemoteStreamTimer();
      engineRef.current?.close();
      pcRef.current = null;
      setHasRemote(false);
      setRemoteStream(null);
      setLocalPlaybackBlocked(false);
      setRemotePlaybackBlocked(false);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = null;
      }
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = null;
      }
    };
  }, [sessionId, setStatus, role, roleReady]);

  function toggleMute() {
    engineRef.current?.setMuted(!muted);
    setMuted((m) => !m);
  }

  async function toggleVideo() {
    if (videoBusy) return;
    setVideoBusy(true);
    try {
      const nextState = !videoOn;
      await engineRef.current?.toggleVideo(nextState);
      const stream = (localVideoRef.current?.srcObject as MediaStream) || null;
      const hasLiveVideo =
        stream?.getVideoTracks().some((track) => track.readyState === 'live') ??
        false;
      setVideoOn(hasLiveVideo);
      if (nextState) {
        void resumeMediaPlayback();
      }
      setError(null);
    } catch {
      setError(t('session.cameraRetry'));
    } finally {
      setVideoBusy(false);
    }
  }

  function sendMessage(textarea: HTMLTextAreaElement | null) {
    if (!textarea) return;
    const text = textarea.value.trim();
    if (!text) return;
    if (sessionId) {
      void sendServerMessage({ sessionId, sender: role, text });
    }
    textarea.value = '';
  }

  return (
    <TooltipProvider>
      <main className="relative isolate flex h-dvh flex-col gap-3 overflow-hidden p-3 md:gap-3 md:p-4 salus-call-shell">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <motion.div
            className="salus-call-orb salus-call-orb-one"
            animate={{ x: [0, 18, 0], y: [0, -16, 0] }}
            transition={{
              duration: 9,
              repeat: Number.POSITIVE_INFINITY,
              ease: 'easeInOut',
            }}
          />
          <motion.div
            className="salus-call-orb salus-call-orb-two"
            animate={{ x: [0, -24, 0], y: [0, 22, 0] }}
            transition={{
              duration: 11,
              repeat: Number.POSITIVE_INFINITY,
              ease: 'easeInOut',
            }}
          />
        </div>
        <AnimatedContainer animation="fadeInDown" duration={0.4}>
          <Card className="shrink-0 border-primary/35 bg-card/97 shadow-sm salus-glassmorphic salus-neon-panel">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div className="flex items-center gap-4">
                <Badge
                  variant="outline"
                  className="border-primary/45 bg-background/80 px-3 py-1.5 text-sm font-semibold salus-role-badge"
                >
                  {role === 'doctor' ? (
                    <>
                      <Stethoscope className="mr-2 size-4" />
                      {roleBadgeText} • {displayLanguageName}
                    </>
                  ) : (
                    <>
                      <UserCircle2 className="mr-2 size-4" />
                      {roleBadgeText} • {displayLanguageName}
                    </>
                  )}
                </Badge>
                <AnimatePresence mode="wait">
                  {!error && !ready && (
                    <motion.div
                      key="connecting"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Badge
                        variant="secondary"
                        className="border border-primary/30 bg-secondary/75 px-3 py-1.5 text-sm"
                      >
                        <div className="size-2 bg-accent rounded-full animate-pulse mr-2" />
                        {t('common.connecting')}
                      </Badge>
                    </motion.div>
                  )}
                  {!error && ready && !isConnected && (
                    <motion.div
                      key="waiting"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Badge
                        variant="secondary"
                        className="border border-primary/30 bg-secondary/75 px-3 py-1.5 text-sm"
                      >
                        <div className="size-2 bg-accent rounded-full mr-2" />
                        {t('session.waitingFor', {
                          name: remoteParticipantLabel,
                        })}
                      </Badge>
                    </motion.div>
                  )}
                  {!error && isConnected && (
                    <motion.div
                      key="connected"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Badge
                        variant="default"
                        className="px-3 py-1.5 text-sm font-semibold salus-shimmer"
                      >
                        <div className="size-2 bg-primary-foreground rounded-full mr-2" />
                        {t('common.connected')}
                      </Badge>
                    </motion.div>
                  )}
                  {error && (
                    <motion.div
                      key="error"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Badge
                        variant="destructive"
                        className="px-3 py-1.5 text-sm"
                      >
                        {error}
                      </Badge>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <MicActivity
                className="min-w-[9rem]"
                stream={
                  (localVideoRef.current?.srcObject as MediaStream) || null
                }
              />
            </CardContent>
          </Card>
        </AnimatedContainer>

        <div className="flex-1 grid min-h-0 grid-cols-1 gap-3 xl:grid-cols-5">
          <AnimatedContainer
            animation="fadeInUp"
            delay={0.1}
            className="xl:col-span-3 flex min-h-0 flex-col gap-3"
          >
            <Card className="flex-1 flex flex-col min-h-0 border-primary/25 salus-glassmorphic salus-neon-panel shadow-lg">
              <CardHeader className="shrink-0 pb-3">
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="flex items-center gap-2.5 text-xl font-semibold">
                    <Video className="size-5" />
                    {t('session.videoConference')}
                  </CardTitle>
                  <LanguageSwitcher />
                </div>
                <CardDescription className="text-sm text-muted-foreground/90">
                  {isConnected
                    ? t('session.liveProgress')
                    : !error && !ready
                      ? t('session.establishing')
                      : t('session.waitingParticipant')}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-3">
                <StaggerContainer
                  staggerDelay={0.15}
                  initialDelay={0.2}
                  className="grid h-full grid-cols-1 gap-3 lg:grid-cols-2"
                >
                  <StaggerItem
                    variants={itemVariants}
                    className="flex flex-col min-h-0"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-semibold tracking-tight">
                        {remoteParticipantLabel}
                      </h3>
                      <Badge variant="outline" className="px-2.5 py-1 text-xs">
                        {!error && !ready
                          ? t('common.connecting')
                          : isConnected
                            ? t('common.connected')
                            : t('common.waiting')}
                      </Badge>
                    </div>
                    <div className="relative flex-1 min-h-0 overflow-hidden rounded-xl border border-primary/30 bg-muted/65 salus-video-gradient salus-video-frame shadow-md">
                      <video
                        ref={remoteVideoRef}
                        className="h-full w-full object-cover"
                        playsInline
                        autoPlay
                      />

                      {remotePlaybackBlocked && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 z-20 flex items-center justify-center bg-background/86 backdrop-blur-md"
                        >
                          <div className="text-center text-muted-foreground">
                            <p className="text-sm font-medium">
                              {t('session.videoPaused')}
                            </p>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="mt-3 salus-session-control-hover"
                              onClick={() => {
                                void resumeMediaPlayback();
                              }}
                            >
                              {t('session.resumeVideo')}
                            </Button>
                          </div>
                        </motion.div>
                      )}

                      {showChatOnlyOverlay && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 z-10 flex items-center justify-center bg-background/88 backdrop-blur-md"
                        >
                          <div className="text-center text-muted-foreground">
                            <UserCircle2 className="mx-auto mb-2.5 size-14" />
                            <p className="text-sm font-medium">
                              {t('session.connectedViaChat', {
                                name: patientDisplayName,
                              })}
                            </p>
                            <p className="mt-1 text-xs opacity-80">
                              {t('session.videoUnavailable')}
                            </p>
                          </div>
                        </motion.div>
                      )}

                      {showConnectingOverlay && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 z-10 flex items-center justify-center bg-background/88 backdrop-blur-md"
                        >
                          <div className="text-center text-muted-foreground">
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{
                                duration: 1.6,
                                repeat: Number.POSITIVE_INFINITY,
                                ease: 'linear',
                              }}
                              className="mx-auto mb-2.5 size-12 rounded-full border-4 border-muted-foreground/45 border-t-primary"
                            />
                            <p className="text-sm font-medium">
                              {t('common.connecting')}
                            </p>
                          </div>
                        </motion.div>
                      )}

                      {showWaitingOverlay && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 z-10 flex items-center justify-center bg-background/88 backdrop-blur-md"
                        >
                          <div className="text-center text-muted-foreground">
                            <motion.div
                              animate={{ scale: [1, 1.07, 1] }}
                              transition={{
                                duration: 1.8,
                                repeat: Number.POSITIVE_INFINITY,
                              }}
                            >
                              <UserCircle2 className="mx-auto mb-2.5 size-14" />
                            </motion.div>
                            <p className="text-sm font-medium">
                              {t('session.waitingFor', {
                                name: remoteParticipantLabel,
                              })}
                            </p>
                          </div>
                        </motion.div>
                      )}

                      {showRemoteCameraOffOverlay && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 z-10 flex items-center justify-center bg-background/86 backdrop-blur-md"
                        >
                          <div className="text-center text-muted-foreground">
                            <VideoOff className="mx-auto mb-2.5 size-14" />
                            <p className="text-sm font-medium">
                              {t('session.cameraIsOff', {
                                name: remoteParticipantLabel,
                              })}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </StaggerItem>

                  <StaggerItem
                    variants={itemVariants}
                    className="flex flex-col min-h-0"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-semibold tracking-tight">
                        {t('session.you')}
                      </h3>
                      <Badge variant="outline" className="px-2.5 py-1 text-xs">
                        {videoOn
                          ? t('session.cameraOn')
                          : t('session.cameraOff')}
                      </Badge>
                    </div>
                    <div className="relative flex-1 min-h-0 overflow-hidden rounded-xl border border-primary/30 bg-muted/65 salus-video-gradient salus-video-frame shadow-md">
                      <video
                        ref={localVideoRef}
                        className="h-full w-full scale-x-[-1] object-cover"
                        playsInline
                        autoPlay
                        muted
                      />

                      <AnimatePresence>
                        {!videoOn && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-10 flex items-center justify-center bg-background/88 backdrop-blur-md"
                          >
                            <div className="text-center text-muted-foreground">
                              <VideoOff className="mx-auto mb-2.5 size-14" />
                              <p className="text-sm font-medium">
                                {t('session.cameraOff')}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {localPlaybackBlocked && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 z-20 flex items-center justify-center bg-background/86 backdrop-blur-md"
                        >
                          <div className="text-center text-muted-foreground">
                            <p className="text-sm font-medium">
                              {t('session.previewPaused')}
                            </p>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="mt-3 salus-session-control-hover"
                              onClick={() => {
                                void resumeMediaPlayback();
                              }}
                            >
                              {t('session.resumePreview')}
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </StaggerItem>
                </StaggerContainer>
              </CardContent>
            </Card>

            <AnimatePresence>
              {showPlaybackBlockedOverlay && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="rounded-lg border border-primary/30 bg-card/85 px-4 py-2 text-sm text-muted-foreground"
                >
                  {t('session.browserPaused')}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatedContainer animation="fadeInUp" delay={0.3}>
              <Card className="shrink-0 border-primary/25 salus-glassmorphic salus-neon-panel shadow-md">
                <CardContent className="p-3">
                  <StaggerContainer
                    staggerDelay={0.05}
                    initialDelay={0.35}
                    className="flex flex-wrap items-center justify-center gap-2.5"
                  >
                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                          >
                            <Button
                              onClick={toggleMute}
                              variant={muted ? 'destructive' : 'default'}
                              size="xl"
                              className={primaryControlButtonClass}
                            >
                              {muted ? (
                                <MicOff className="mr-2 size-5" />
                              ) : (
                                <Mic className="mr-2 size-5" />
                              )}
                              {muted ? t('session.unmute') : t('session.mute')}
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {muted
                            ? t('session.unmuteMicrophone')
                            : t('session.muteMicrophone')}
                        </TooltipContent>
                      </Tooltip>
                    </StaggerItem>

                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                          >
                            <Button
                              onClick={toggleVideo}
                              variant={videoOn ? 'default' : 'secondary'}
                              size="xl"
                              className={primaryControlButtonClass}
                              disabled={videoBusy}
                            >
                              {videoOn ? (
                                <Video className="mr-2 size-5" />
                              ) : (
                                <VideoOff className="mr-2 size-5" />
                              )}
                              {videoBusy
                                ? t('session.switching')
                                : t('session.camera')}
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {videoOn
                            ? t('session.turnOffCamera')
                            : t('session.turnOnCamera')}
                        </TooltipContent>
                      </Tooltip>
                    </StaggerItem>

                    <Separator
                      orientation="vertical"
                      className="hidden h-8 lg:block"
                    />

                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                          >
                            <Button
                              variant="outline"
                              onClick={() => setShowTui(true)}
                              size="xl"
                              className={outlineControlButtonClass}
                            >
                              <Terminal className="mr-2 size-5" />
                              {t('session.tui')}
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {t('session.switchText')}
                        </TooltipContent>
                      </Tooltip>
                    </StaggerItem>

                    <StaggerItem variants={itemVariants}>
                      <motion.div
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        <Button
                          onClick={reconnectCall}
                          variant="outline"
                          size="xl"
                          className={outlineControlButtonClass}
                          disabled={reconnectBusy}
                        >
                          <RefreshCw className="mr-2 size-5" />
                          {reconnectBusy
                            ? t('session.reconnecting')
                            : t('session.reconnect')}
                        </Button>
                      </motion.div>
                    </StaggerItem>

                    <StaggerItem variants={itemVariants}>
                      <motion.div
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        <Button
                          onClick={() => router.push('/')}
                          variant="outline"
                          size="xl"
                          className={outlineControlButtonClass}
                        >
                          <House className="mr-2 size-5" />
                          {t('common.home')}
                        </Button>
                      </motion.div>
                    </StaggerItem>

                    <Separator
                      orientation="vertical"
                      className="hidden h-8 lg:block"
                    />

                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            transition={{
                              type: 'spring',
                              stiffness: 400,
                              damping: 17,
                            }}
                          >
                            <Button
                              onClick={async () => {
                                if (sessionId) {
                                  try {
                                    await setStatus({
                                      sessionId,
                                      status: 'ended',
                                    });
                                  } catch {}
                                }
                                router.push(
                                  `/session/${sessionId}/summary?lang=${lang}`,
                                );
                              }}
                              variant="destructive"
                              size="xl"
                              className={destructiveControlButtonClass}
                            >
                              <PhoneOff className="mr-2 size-5" />
                              {t('session.endCall')}
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {t('session.consultation')}
                        </TooltipContent>
                      </Tooltip>
                    </StaggerItem>
                  </StaggerContainer>
                </CardContent>
              </Card>
            </AnimatedContainer>
          </AnimatedContainer>

          <AnimatedContainer
            animation="slideInRight"
            delay={0.2}
            className="xl:col-span-2 flex flex-col gap-3 min-h-0"
          >
            <Card className="flex-1 flex flex-col min-h-0 border-primary/35 bg-card/95 salus-neon-panel shadow-lg min-h-[26rem]">
              <CardHeader className="shrink-0 pb-3">
                <CardTitle className="flex items-center gap-2.5 text-xl font-semibold">
                  <MessageSquare className="size-5" />
                  {t('session.chat')}
                </CardTitle>
                <CardDescription className="text-sm text-muted-foreground/90">
                  {t('session.liveMessages')}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex min-h-0 flex-col gap-2.5">
                <ScrollArea className="flex-1 min-h-0 pr-3">
                  <div className="space-y-2.5">
                    {(serverMessages ?? []).map((m) => (
                      <MessageAnimation
                        key={m._id}
                        id={m._id}
                        isOwn={m.sender === role}
                      >
                        <div
                          className={`flex ${m.sender === role ? 'justify-end' : 'justify-start'}`}
                        >
                          <motion.div
                            whileHover={{ scale: 1.02 }}
                            className={`max-w-[88%] rounded-lg border px-3.5 py-2.5 shadow-sm ${
                              m.sender === role
                                ? 'border-primary/55 bg-primary text-primary-foreground'
                                : 'border-primary/25 bg-background text-foreground'
                            }`}
                          >
                            <div
                              className={`mb-1 text-xs font-semibold ${
                                m.sender === role
                                  ? 'text-primary-foreground/90'
                                  : 'text-primary/80'
                              }`}
                            >
                              {m.sender === 'doctor'
                                ? doctorDisplayName
                                : patientDisplayName}
                              {m.sender === 'patient'
                                ? ` • ${remoteLanguageName}`
                                : ''}
                            </div>
                            <p className="text-sm leading-relaxed font-medium">
                              {m.text}
                            </p>
                          </motion.div>
                        </div>
                      </MessageAnimation>
                    ))}
                  </div>
                </ScrollArea>

                <div className="flex shrink-0 gap-2">
                  <Textarea
                    placeholder={t('session.typeMessage')}
                    className="min-h-[52px] resize-none flex-1 bg-background/90 border-primary/25 px-3.5 py-2.5 text-sm focus:border-primary/50 transition-colors"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage(e.currentTarget);
                      }
                    }}
                  />
                  <motion.div
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <Button
                      size="icon"
                      className="size-[52px] rounded-lg salus-button-gradient salus-neon-pulse-btn salus-session-control-hover"
                      onClick={() => {
                        const textarea = document.querySelector(
                          'textarea',
                        ) as HTMLTextAreaElement;
                        sendMessage(textarea);
                      }}
                    >
                      <Send className="size-5" />
                    </Button>
                  </motion.div>
                </div>
              </CardContent>
            </Card>
            <div className="shrink-0">
              <NotesPanel sessionId={sessionId} readOnly={role !== 'doctor'} />
            </div>
          </AnimatedContainer>
        </div>

        <TuiFallbackDialog
          open={showTui}
          onOpenChange={setShowTui}
          sessionId={sessionId}
        />
      </main>
    </TooltipProvider>
  );
}
