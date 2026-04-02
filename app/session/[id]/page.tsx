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
import { PeerJsEngine } from '@/lib/call/PeerJsEngine';
import { authClient } from '@/lib/auth-client';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { NotesPanel } from '@/components/NotesPanel';
import { MicActivity } from '@/components/MicActivity';
import { AnimatedContainer } from '@/components/animations/AnimatedContainer';
import { StaggerContainer, StaggerItem, itemVariants } from '@/components/animations/StaggerContainer';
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
  Sparkles,
} from 'lucide-react';

type Role = 'patient' | 'doctor';

export default function SessionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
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
  const [showTui, setShowTui] = useState(false);
  const [hasRemote, setHasRemote] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const serverMessages = useQuery(
    api.index.listMessages,
    sessionId ? { sessionId } : 'skip',
  );
  const sendServerMessage = useMutation(api.index.sendMessage);
  const setStatus = useMutation(api.index.setSessionStatus);
  const sessionInfo = useQuery(
    api.index.getSession,
    sessionId ? { sessionId } : 'skip',
  );

  const hasPatientMessages = useMemo(
    () => (serverMessages ?? []).some((m) => m.sender === 'patient'),
    [serverMessages],
  );

  const doctorDisplayName = useMemo(() => {
    const authName = authSession?.user?.name?.trim();
    if (authName) {
      return /^dr\.?\s/i.test(authName) ? authName : `Dr. ${authName}`;
    }

    const claimedName = sessionInfo?.claimedByDoctor?.trim();
    if (claimedName) {
      return /^dr\.?\s/i.test(claimedName)
        ? claimedName
        : `Dr. ${claimedName}`;
    }

    return 'Doctor';
  }, [authSession?.user?.name, sessionInfo?.claimedByDoctor]);

  const remoteParticipantLabel =
    role === 'doctor' ? 'Patient' : doctorDisplayName;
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
  const roleBadgeText =
    role === 'doctor' ? doctorDisplayName : `Patient - ${doctorDisplayName}`;
  const primaryControlButtonClass =
    'h-[60px] rounded-xl px-8 text-lg font-semibold tracking-tight salus-neon-pulse-btn';
  const outlineControlButtonClass =
    'h-[60px] rounded-xl border-primary/45 bg-background/80 px-8 text-lg font-semibold text-foreground salus-neon-outline-btn';
  const destructiveControlButtonClass =
    'h-[60px] rounded-xl px-8 text-lg font-semibold tracking-tight salus-neon-danger-btn';

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const engineRef = useRef<PeerJsEngine | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);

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
        setRemoteStream(remote);

        const syncRemoteState = () => {
          const hasLiveVideo = remote
            .getVideoTracks()
            .some((track) => track.readyState === 'live' && !track.muted);
          setHasRemote(hasLiveVideo);
          if (!hasLiveVideo) {
            const hasAnyLiveTrack = remote
              .getTracks()
              .some((track) => track.readyState === 'live');
            if (!hasAnyLiveTrack) {
              setRemoteStream(null);
              const remoteVideo = remoteVideoRef.current;
              if (remoteVideo) {
                remoteVideo.srcObject = null;
              }
            }
          }
        };

        for (const track of remote.getTracks()) {
          track.onended = syncRemoteState;
        }
        for (const track of remote.getVideoTracks()) {
          track.onmute = syncRemoteState;
          track.onunmute = () => {
            setHasRemote(true);
            setError(null);
          };
        }

        const v = remoteVideoRef.current;
        if (v) {
          if (v.srcObject !== remote) {
            v.srcObject = null;
            v.srcObject = remote;
          }
          void v.play().catch((playError) => {
            console.warn('Remote video playback failed:', playError);
          });
        }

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
          setRemoteStream(null);
          const remoteVideo = remoteVideoRef.current;
          if (remoteVideo) {
            remoteVideo.srcObject = null;
          }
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
        const v = localVideoRef.current;
        if (v) {
          v.srcObject = null;
          v.srcObject = local;
          v.muted = true;
          void v.play().catch((playError) => {
            console.warn('Local video playback failed:', playError);
          });
        }

        setVideoOn(local.getVideoTracks().length > 0);
        pcRef.current = engine.getPeerConnection();
        setReady(true);
        if (sessionId) {
          try {
            await setStatus({ sessionId, status: 'in_call' });
          } catch {}
        }
      })
      .catch((e) => setError(e?.message ?? 'Failed to start'));

    return () => {
      engineRef.current?.close();
      pcRef.current = null;
      setHasRemote(false);
      setRemoteStream(null);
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
      const trackCount = stream?.getVideoTracks().length ?? 0;
      setVideoOn(trackCount > 0);
      setError(null);
    } catch {
      setError('Could not switch camera. Please retry.');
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
      <main className="relative isolate flex h-dvh flex-col gap-3 overflow-hidden p-3 md:gap-4 md:p-4 salus-call-shell">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <motion.div
            className="salus-call-orb salus-call-orb-one"
            animate={{ x: [0, 18, 0], y: [0, -16, 0] }}
            transition={{ duration: 9, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
          />
          <motion.div
            className="salus-call-orb salus-call-orb-two"
            animate={{ x: [0, -24, 0], y: [0, 22, 0] }}
            transition={{ duration: 11, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
          />
        </div>
        <AnimatedContainer animation="fadeInDown" duration={0.4}>
          <Card className="shrink-0 border-primary/35 bg-card/97 shadow-sm salus-glassmorphic salus-neon-panel">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
              <div className="flex items-center gap-4">
                <Badge
                  variant="outline"
                  className="border-primary/45 bg-background/80 px-4 py-2 text-base font-semibold salus-role-badge"
                >
                  {role === 'doctor' ? (
                    <>
                      <Stethoscope className="mr-2.5 size-5" />
                      {roleBadgeText}
                    </>
                  ) : (
                    <>
                      <UserCircle2 className="mr-2.5 size-5" />
                      {roleBadgeText}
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
                        Connecting...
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
                        Waiting for {remoteParticipantLabel}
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
                        Connected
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
                      <Badge variant="destructive" className="px-3 py-1.5 text-sm">
                        {error}
                      </Badge>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="hidden md:flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary/80">
                <Sparkles className="size-3" />
                Enhanced
              </div>
              <MicActivity
                className="min-w-[11rem]"
                stream={(localVideoRef.current?.srcObject as MediaStream) || null}
              />
            </CardContent>
          </Card>
        </AnimatedContainer>

        <div className="flex-1 grid grid-cols-1 xl:grid-cols-5 gap-4 min-h-0">
          <AnimatedContainer animation="fadeInUp" delay={0.1} className="xl:col-span-3 flex flex-col gap-4 min-h-0">
            <Card className="flex-1 flex flex-col min-h-0 border-primary/25 salus-glassmorphic salus-neon-panel shadow-lg">
              <CardHeader className="shrink-0 pb-4">
                <CardTitle className="flex items-center gap-3 text-2xl font-semibold">
                  <Video className="size-6" />
                  Video Conference
                </CardTitle>
                <CardDescription className="text-base text-muted-foreground/90">
                  {isConnected
                    ? 'Live session in progress'
                    : !error && !ready
                      ? 'Establishing connection...'
                      : 'Waiting for participant'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-4">
                <StaggerContainer
                  staggerDelay={0.15}
                  initialDelay={0.2}
                  className="grid h-full grid-cols-1 gap-4 lg:grid-cols-2"
                >
                  <StaggerItem variants={itemVariants} className="flex flex-col min-h-0">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-base font-semibold tracking-tight">
                        {remoteParticipantLabel}
                      </h3>
                      <Badge variant="outline" className="text-sm px-3 py-1.5">
                        {!error && !ready
                          ? 'Connecting'
                          : isConnected
                            ? 'Connected'
                            : 'Waiting'}
                      </Badge>
                    </div>
                    <div className="relative flex-1 min-h-0 overflow-hidden rounded-2xl border border-primary/30 bg-muted/65 salus-video-gradient salus-video-frame shadow-md">
                      <video
                        ref={remoteVideoRef}
                        className="h-full w-full object-cover"
                        playsInline
                        autoPlay
                      />

                      {showChatOnlyOverlay && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 z-10 flex items-center justify-center bg-background/88 backdrop-blur-md"
                        >
                          <div className="text-center text-muted-foreground">
                            <UserCircle2 className="mx-auto mb-3 size-16" />
                            <p className="text-base font-medium">
                              Patient connected via text chat
                            </p>
                            <p className="mt-1 text-sm opacity-80">
                              Video unavailable in TUI mode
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
                              className="mx-auto mb-3 size-14 rounded-full border-4 border-muted-foreground/45 border-t-primary"
                            />
                            <p className="text-base font-medium">Connecting...</p>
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
                              transition={{ duration: 1.8, repeat: Number.POSITIVE_INFINITY }}
                            >
                              <UserCircle2 className="mx-auto mb-3 size-16" />
                            </motion.div>
                            <p className="text-base font-medium">
                              Waiting for {remoteParticipantLabel}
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
                            <VideoOff className="mx-auto mb-3 size-16" />
                            <p className="text-base font-medium">
                              {remoteParticipantLabel} camera is off
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </StaggerItem>

                  <StaggerItem variants={itemVariants} className="flex flex-col min-h-0">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-base font-semibold tracking-tight">You</h3>
                      <Badge variant="outline" className="px-3 py-1.5 text-sm">
                        {videoOn ? 'Camera On' : 'Camera Off'}
                      </Badge>
                    </div>
                    <div className="relative flex-1 min-h-0 overflow-hidden rounded-2xl border border-primary/30 bg-muted/65 salus-video-gradient salus-video-frame shadow-md">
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
                              <VideoOff className="mx-auto mb-3 size-16" />
                              <p className="text-base font-medium">Camera Off</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </StaggerItem>
                </StaggerContainer>
              </CardContent>
            </Card>

            <AnimatedContainer animation="fadeInUp" delay={0.3}>
              <Card className="shrink-0 border-primary/25 salus-glassmorphic salus-neon-panel shadow-md">
                <CardContent className="p-4">
                  <StaggerContainer
                    staggerDelay={0.05}
                    initialDelay={0.35}
                    className="flex flex-wrap items-center justify-center gap-3"
                  >
                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                            <Button
                              onClick={toggleMute}
                              variant={muted ? 'destructive' : 'default'}
                              size="xl"
                              className={primaryControlButtonClass}
                            >
                              {muted ? (
                                <MicOff className="mr-2.5 size-6" />
                              ) : (
                                <Mic className="mr-2.5 size-6" />
                              )}
                              {muted ? 'Unmute' : 'Mute'}
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {muted ? 'Unmute microphone' : 'Mute microphone'}
                        </TooltipContent>
                      </Tooltip>
                    </StaggerItem>

                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                            <Button
                              onClick={toggleVideo}
                              variant={videoOn ? 'default' : 'secondary'}
                              size="xl"
                              className={primaryControlButtonClass}
                              disabled={videoBusy}
                            >
                              {videoOn ? (
                                <Video className="mr-2.5 size-6" />
                              ) : (
                                <VideoOff className="mr-2.5 size-6" />
                              )}
                              {videoBusy ? 'Switching...' : 'Camera'}
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {videoOn ? 'Turn off camera' : 'Turn on camera'}
                        </TooltipContent>
                      </Tooltip>
                    </StaggerItem>

                    <Separator orientation="vertical" className="hidden h-9 lg:block" />

                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                            <Button
                              variant="outline"
                              onClick={() => setShowTui(true)}
                              size="xl"
                              className={outlineControlButtonClass}
                            >
                              <Terminal className="mr-2.5 size-6" />
                              TUI
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>
                          Switch to text-based interface
                        </TooltipContent>
                      </Tooltip>
                    </StaggerItem>

                    <StaggerItem variants={itemVariants}>
                      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        <Button
                          onClick={() => router.refresh()}
                          variant="outline"
                          size="xl"
                          className={outlineControlButtonClass}
                        >
                          <RefreshCw className="mr-2.5 size-6" />
                          Reconnect
                        </Button>
                      </motion.div>
                    </StaggerItem>

                    <Separator orientation="vertical" className="hidden h-9 lg:block" />

                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div 
                            whileHover={{ scale: 1.08 }} 
                            whileTap={{ scale: 0.95 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                          >
                            <Button
                              onClick={async () => {
                                if (sessionId) {
                                  try {
                                    await setStatus({ sessionId, status: 'ended' });
                                  } catch {}
                                }
                                router.push(`/session/${sessionId}/summary`);
                              }}
                              variant="destructive"
                              size="xl"
                              className={destructiveControlButtonClass}
                            >
                              <PhoneOff className="mr-2.5 size-6" />
                              End Call
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>End the consultation</TooltipContent>
                      </Tooltip>
                    </StaggerItem>
                  </StaggerContainer>
                </CardContent>
              </Card>
            </AnimatedContainer>
          </AnimatedContainer>

          <AnimatedContainer animation="slideInRight" delay={0.2} className="xl:col-span-2 flex flex-col gap-4 min-h-0">
            <Card className="flex-1 flex flex-col min-h-0 border-primary/30 salus-glassmorphic salus-neon-panel shadow-lg min-h-[26rem]">
              <CardHeader className="shrink-0 pb-4">
                <CardTitle className="flex items-center gap-3 text-2xl font-semibold">
                  <MessageSquare className="size-6" />
                  Session Chat
                </CardTitle>
                <CardDescription className="text-base text-muted-foreground/90">
                  Live messages with your care partner
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col gap-3 min-h-0">
                <ScrollArea className="flex-1 min-h-0 pr-3">
                  <div className="space-y-3">
                    {(serverMessages ?? []).map((m) => (
                      <MessageAnimation key={m._id} id={m._id} isOwn={m.sender === role}>
                        <div
                          className={`flex ${m.sender === role ? 'justify-end' : 'justify-start'}`}
                        >
                           <motion.div
                             whileHover={{ scale: 1.02 }}
                            className={`max-w-[88%] rounded-xl px-4 py-3 shadow-sm ${
                               m.sender === role
                                 ? 'bg-primary text-primary-foreground salus-mesh-gradient'
                                 : 'bg-secondary/70 text-foreground backdrop-blur-sm'
                              }`}
                            >
                             <div className="mb-1 text-sm font-semibold opacity-80">
                               {m.sender === 'doctor' ? 'Doctor' : 'Patient'}
                             </div>
                             <p className="text-base leading-relaxed">{m.text}</p>
                          </motion.div>
                        </div>
                      </MessageAnimation>
                    ))}
                  </div>
                </ScrollArea>

                <div className="flex gap-2 shrink-0">
                  <Textarea
                    placeholder="Type a message..."
                    className="min-h-[60px] resize-none flex-1 bg-background/90 border-primary/25 px-4 py-3 text-base focus:border-primary/50 transition-colors"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage(e.currentTarget);
                      }
                    }}
                  />
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <Button
                      size="icon"
                      className="size-[60px] rounded-xl salus-button-gradient salus-neon-pulse-btn"
                      onClick={() => {
                        const textarea = document.querySelector(
                          'textarea',
                        ) as HTMLTextAreaElement;
                        sendMessage(textarea);
                      }}
                    >
                      <Send className="size-6" />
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
