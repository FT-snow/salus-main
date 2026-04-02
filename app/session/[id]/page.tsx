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
  const [showTui, setShowTui] = useState(false);
  const [hasRemote, setHasRemote] = useState(false);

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
        const v = remoteVideoRef.current;
        if (v) {
          v.srcObject = remote;
          v.play().catch(() => {});
        }
        setHasRemote(true);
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
          v.srcObject = local;
          v.muted = true;
          v.play().catch(() => {});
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
    };
  }, [sessionId, setStatus, role, roleReady]);

  function toggleMute() {
    engineRef.current?.setMuted(!muted);
    setMuted((m) => !m);
  }

  async function toggleVideo() {
    const stream = (localVideoRef.current?.srcObject as MediaStream) || null;
    if (!stream) return;
    if (videoOn) {
      for (const t of stream.getVideoTracks()) t.stop();
      setVideoOn(false);
      return;
    }
    try {
      await engineRef.current?.toggleVideo(true);
      setVideoOn(true);
    } catch {}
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
      <main className="flex h-dvh flex-col gap-3 overflow-hidden p-3 md:gap-4 md:p-4">
        <AnimatedContainer animation="fadeInDown" duration={0.4}>
          <Card className="shrink-0 border-primary/20 bg-card/96 shadow-sm salus-glassmorphic">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="border-primary/30 bg-background/70 px-3 py-1">
                  {role === 'doctor' ? (
                    <>
                      <Stethoscope className="size-4 mr-2" />
                      Doctor
                    </>
                  ) : (
                    <>
                      <UserCircle2 className="size-4 mr-2" />
                      Patient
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
                      <Badge variant="secondary" className="border border-primary/20 bg-secondary/70">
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
                      <Badge variant="secondary" className="border border-primary/20 bg-secondary/70">
                        <div className="size-2 bg-accent rounded-full mr-2" />
                        Waiting for {role === 'doctor' ? 'patient' : 'doctor'}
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
                      <Badge variant="default" className="salus-shimmer">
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
                      <Badge variant="destructive" className="px-3 py-1">
                        {error}
                      </Badge>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <MicActivity
                stream={(localVideoRef.current?.srcObject as MediaStream) || null}
              />
            </CardContent>
          </Card>
        </AnimatedContainer>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-0">
          <AnimatedContainer animation="fadeInUp" delay={0.1} className="lg:col-span-2 flex flex-col gap-4 min-h-0">
            <Card className="flex-1 flex flex-col min-h-0 border-primary/20 salus-glassmorphic shadow-lg">
              <CardHeader className="shrink-0 pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Video className="size-5" />
                  Video Conference
                </CardTitle>
                <CardDescription>
                  {isConnected
                    ? 'Live session in progress'
                    : !error && !ready
                      ? 'Establishing connection...'
                      : 'Waiting for participant'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-4">
                <StaggerContainer staggerDelay={0.15} initialDelay={0.2} className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full">
                  <StaggerItem variants={itemVariants} className="flex flex-col min-h-0">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-medium">
                        {role === 'doctor' ? 'Patient' : 'Doctor'}
                      </h3>
                      <Badge variant="outline" className="text-xs">
                        {!error && !ready
                          ? 'Connecting'
                          : isConnected
                            ? 'Connected'
                            : 'Waiting'}
                      </Badge>
                    </div>
                    <div className="relative flex-1 min-h-0 overflow-hidden rounded-xl border border-primary/20 bg-muted/60 salus-video-gradient shadow-md">
                      <video
                        ref={remoteVideoRef}
                        className="w-full h-full object-cover"
                        playsInline
                        autoPlay
                      />

                      {(() => {
                        const hasPatientMessages = (serverMessages ?? []).some(
                          (m) => m.sender === 'patient',
                        );
                        if (role === 'doctor' && hasPatientMessages) {
                          return (
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="absolute inset-0 flex items-center justify-center bg-background/90 backdrop-blur-md"
                            >
                              <div className="text-center text-muted-foreground">
                                <UserCircle2 className="size-16 mx-auto mb-3" />
                                <p className="text-sm">
                                  Patient connected via TUI (chat-only)
                                </p>
                              </div>
                            </motion.div>
                          );
                        }
                        if (!error && !ready && !hasRemote) {
                          return (
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="absolute inset-0 flex items-center justify-center bg-background/90 backdrop-blur-md"
                            >
                              <div className="text-center text-muted-foreground">
                                <motion.div 
                                  animate={{ rotate: 360 }}
                                  transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY, ease: 'linear' }}
                                  className="size-12 border-4 border-muted-foreground border-t-primary rounded-full mx-auto mb-3" 
                                />
                                <p className="text-sm">Connecting...</p>
                              </div>
                            </motion.div>
                          );
                        }
                        return null;
                      })()}

                      {ready && !hasRemote && !error && (
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="absolute inset-0 flex items-center justify-center bg-background/90 backdrop-blur-md"
                        >
                          <div className="text-center text-muted-foreground">
                            <motion.div
                              animate={{ scale: [1, 1.1, 1] }}
                              transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY }}
                            >
                              <UserCircle2 className="size-16 mx-auto mb-3" />
                            </motion.div>
                            <p className="text-sm">
                              Waiting for{' '}
                              {role === 'doctor' ? 'patient' : 'doctor'}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </StaggerItem>

                  <StaggerItem variants={itemVariants} className="flex flex-col min-h-0">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-medium">You</h3>
                      <Badge variant="outline" className="text-xs">
                        {videoOn ? 'Camera On' : 'Camera Off'}
                      </Badge>
                    </div>
                    <div className="relative flex-1 min-h-0 overflow-hidden rounded-xl border border-primary/20 bg-muted/60 salus-video-gradient shadow-md">
                      <video
                        ref={localVideoRef}
                        className="w-full h-full object-cover scale-x-[-1]"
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
                            className="absolute inset-0 flex items-center justify-center bg-background/90 backdrop-blur-md"
                          >
                            <div className="text-center text-muted-foreground">
                              <VideoOff className="size-16 mx-auto mb-3" />
                              <p className="text-sm">Camera Off</p>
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
              <Card className="shrink-0 border-primary/20 salus-glassmorphic shadow-md">
                <CardContent className="p-4">
                  <StaggerContainer staggerDelay={0.05} initialDelay={0.35} className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                            <Button
                              onClick={toggleMute}
                              variant={muted ? 'destructive' : 'default'}
                              size="sm"
                              className="h-10 px-4"
                            >
                              {muted ? (
                                <MicOff className="size-4 mr-2" />
                              ) : (
                                <Mic className="size-4 mr-2" />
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
                              size="sm"
                              className="h-10 px-4"
                            >
                              {videoOn ? (
                                <Video className="size-4 mr-2" />
                              ) : (
                                <VideoOff className="size-4 mr-2" />
                              )}
                              Camera
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {videoOn ? 'Turn off camera' : 'Turn on camera'}
                        </TooltipContent>
                      </Tooltip>
                    </StaggerItem>

                    <Separator orientation="vertical" className="h-6" />

                    <StaggerItem variants={itemVariants}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                            <Button
                              variant="outline"
                              onClick={() => setShowTui(true)}
                              size="sm"
                              className="h-10 border-primary/30 bg-background/70 px-4"
                            >
                              <Terminal className="size-4 mr-2" />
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
                          size="sm"
                          className="h-10 border-primary/30 bg-background/70 px-4"
                        >
                          <RefreshCw className="size-4 mr-2" />
                          Reconnect
                        </Button>
                      </motion.div>
                    </StaggerItem>

                    <Separator orientation="vertical" className="h-6" />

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
                              size="sm"
                              className="h-10 px-4 salus-glow-border"
                            >
                              <PhoneOff className="size-4 mr-2" />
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

          <AnimatedContainer animation="slideInRight" delay={0.2} className="flex flex-col gap-4 min-h-0">
            <Card className="flex-1 flex flex-col min-h-0 border-primary/20 salus-glassmorphic shadow-lg">
              <CardHeader className="shrink-0 pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageSquare className="size-4" />
                  Chat
                </CardTitle>
                <CardDescription>
                  Communicate during the session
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
                            className={`max-w-[85%] rounded-xl px-4 py-2.5 shadow-sm ${
                              m.sender === role
                                ? 'bg-primary text-primary-foreground salus-mesh-gradient'
                                : 'bg-secondary/70 text-foreground backdrop-blur-sm'
                             }`}
                           >
                            <div className="text-xs opacity-75 mb-1 font-medium">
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
                    className="min-h-[44px] resize-none flex-1 bg-background/90 border-primary/20 focus:border-primary/40 transition-colors"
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
                      className="h-[44px] w-11 salus-button-gradient"
                      onClick={() => {
                        const textarea = document.querySelector(
                          'textarea',
                        ) as HTMLTextAreaElement;
                        sendMessage(textarea);
                      }}
                    >
                      <Send className="size-4" />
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
