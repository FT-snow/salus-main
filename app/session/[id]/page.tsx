'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from 'convex/react';
import {
  AudioLines,
  MessageSquareText,
  Mic,
  MicOff,
  PhoneOff,
  Play,
  RefreshCw,
  SquareTerminal,
  Video,
  VideoOff,
} from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { Logo } from '@/components/AppHeader';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLanguage } from '@/components/LanguageProvider';
import { Modal } from '@/components/Modal';
import { TriageDetails } from '@/components/TriageDetails';
import { VisitMessage } from '@/components/VisitMessage';
import { MessagesPanel } from '@/components/session/MessagesPanel';
import { MicLevel } from '@/components/session/MicLevel';
import { NotesPanel } from '@/components/session/NotesPanel';
import { TerminalDialog } from '@/components/session/TerminalDialog';
import { Button } from '@/components/ui/button';
import { useCall } from '@/hooks/use-call';
import { useOnline } from '@/hooks/use-online';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

type Role = 'patient' | 'doctor';
type Panel = 'messages' | 'request' | 'notes';

export default function SessionPage() {
  const { id: sessionId } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, lang } = useLanguage();
  const online = useOnline();

  const { data: authSession, isPending: authPending } = authClient.useSession();
  const queryRole = searchParams.get('role');
  const roleFromQuery =
    queryRole === 'doctor' || queryRole === 'patient' ? queryRole : null;
  const role: Role =
    roleFromQuery ?? (authSession?.user ? 'doctor' : 'patient');
  const roleReady = roleFromQuery !== null || !authPending;

  const session = useQuery(api.index.getSession, { sessionId });
  const notes = useQuery(api.index.getNotes, { sessionId });
  const messages = useQuery(api.index.listMessages, { sessionId });
  const setStatus = useMutation(api.index.setSessionStatus);

  const [showTerminal, setShowTerminal] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [panel, setPanel] = useState<Panel>('messages');

  const status = session?.status;
  // Joining now would mark the request as "in call" and drop it from the
  // doctors' queue before any doctor has seen it.
  const tooEarly = role === 'patient' && status === 'waiting';
  const canCall =
    roleReady && Boolean(session) && status !== 'ended' && !tooEarly;

  const statusRef = useRef(status);
  statusRef.current = status;
  const markInCall = useCallback(() => {
    if (statusRef.current === 'ended') return;
    void setStatus({ sessionId, status: 'in_call' }).catch(() => {});
  }, [sessionId, setStatus]);

  const call = useCall({
    sessionId,
    role,
    enabled: canCall,
    onStarted: markInCall,
  });

  useEffect(() => {
    if (tooEarly) {
      router.replace(`/session/${sessionId}/waiting?role=patient&lang=${lang}`);
    }
  }, [tooEarly, router, sessionId, lang]);

  const summaryHref = `/session/${sessionId}/summary?role=${role}&lang=${lang}`;

  if (session === undefined || !roleReady || tooEarly) {
    return <VisitMessage title={t('waiting.loading')} busy />;
  }
  if (session === null) {
    return (
      <VisitMessage
        title={t('waiting.missingTitle')}
        body={t('waiting.missingBody')}
      >
        <Button asChild size="lg">
          <Link href={role === 'doctor' ? '/doctor/queue' : '/patient'}>
            {role === 'doctor' ? t('summary.queue') : t('landing.start')}
          </Link>
        </Button>
      </VisitMessage>
    );
  }
  if (status === 'ended') {
    return (
      <VisitMessage
        title={t('session.endedTitle')}
        body={t('session.endedBody')}
      >
        <Button asChild size="lg">
          <Link href={summaryHref}>{t('session.openSummary')}</Link>
        </Button>
        {role === 'doctor' ? (
          <Button asChild size="lg" variant="outline">
            <Link href="/doctor/queue">{t('summary.queue')}</Link>
          </Button>
        ) : null}
      </VisitMessage>
    );
  }

  const name =
    role === 'doctor' ? t('session.namePatient') : t('session.nameDoctor');
  const otherHasWritten = messages?.some((m) => m.sender !== role) ?? false;
  const textOnly = call.phase === 'off';
  const mode = textOnly ? 'text' : call.cameraOn ? 'video' : 'sound';
  const modeKnown = textOnly || call.phase === 'ready';

  const state = !online
    ? { tone: 'bad', text: t('session.state.offline') }
    : textOnly
      ? { tone: 'idle', text: t('session.state.text') }
      : call.phase === 'error'
        ? { tone: 'bad', text: t('session.state.error') }
        : call.phase === 'starting'
          ? { tone: 'idle', text: t('session.state.starting') }
          : !call.connected
            ? { tone: 'idle', text: t('session.state.waiting', { name }) }
            : call.weak
              ? { tone: 'weak', text: t('session.state.weak') }
              : {
                  tone: 'good',
                  text: t('session.state.connected', { name }),
                };

  function endVisit() {
    // Not awaited: while offline it stays queued and must not block leaving.
    void setStatus({ sessionId, status: 'ended' }).catch(() => {});
    call.stop();
    router.push(summaryHref);
  }

  const modes = [
    {
      id: 'video',
      icon: Video,
      onClick: () => (textOnly ? call.start(false) : call.setCamera(true)),
    },
    {
      id: 'sound',
      icon: AudioLines,
      onClick: () => (textOnly ? call.start(true) : call.setCamera(false)),
    },
    { id: 'text', icon: MessageSquareText, onClick: () => call.stop() },
  ] as const;

  const panels: Array<{ id: Panel; label: string }> = [
    { id: 'messages', label: t('session.messages') },
  ];
  if (role === 'doctor') {
    panels.push(
      { id: 'request', label: t('session.request') },
      { id: 'notes', label: t('session.notes') },
    );
  } else if (notes?.body.trim()) {
    panels.push({ id: 'notes', label: t('summary.notes') });
  }
  const activePanel = panels.some((p) => p.id === panel) ? panel : 'messages';

  return (
    <div className="flex h-dvh min-h-[36rem] flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-4">
          <Logo className="h-8 max-sm:hidden" />
          <div className="min-w-0">
            <h1 className="text-lg font-semibold leading-tight">
              {role === 'doctor'
                ? t('session.titleDoctor')
                : t('session.title')}
            </h1>
            <p
              role="status"
              className="flex items-center gap-2 leading-tight"
              data-state={state.tone}
            >
              <span
                aria-hidden
                className={cn(
                  'size-3 shrink-0 rounded-full',
                  state.tone === 'good' && 'bg-good',
                  state.tone === 'weak' && 'bg-[#c77700]',
                  state.tone === 'bad' && 'bg-emergency',
                  state.tone === 'idle' && 'border-2 border-foreground',
                )}
              />
              {state.text}
            </p>
          </div>
        </div>
        <LanguageSwitcher className="max-sm:hidden" />
        <div
          role="group"
          aria-label={t('session.modes')}
          className="grid grid-cols-4 gap-1 rounded-md bg-secondary p-1 max-sm:w-full"
        >
          {modes.map(({ id, icon: Icon, onClick }) => (
            <button
              key={id}
              type="button"
              aria-pressed={modeKnown && mode === id}
              disabled={
                call.cameraBusy || (call.phase === 'starting' && id !== 'text')
              }
              onClick={() => {
                if (mode !== id || !modeKnown) void onClick();
              }}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded px-2 font-semibold hover:bg-accent disabled:cursor-wait aria-pressed:bg-primary aria-pressed:text-white sm:px-4"
            >
              <Icon className="size-5 max-sm:hidden" aria-hidden />
              {t(`session.mode.${id}`)}
            </button>
          ))}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setShowTerminal(true)}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded px-2 font-semibold hover:bg-accent sm:px-4"
          >
            <SquareTerminal className="size-5 max-sm:hidden" aria-hidden />
            {t('session.mode.terminal')}
          </button>
        </div>
      </header>

      <main
        id="main"
        className={cn(
          'flex min-h-0 flex-1 flex-col lg:grid',
          !textOnly && 'lg:grid-cols-[minmax(0,1fr)_26rem]',
        )}
      >
        <section
          aria-label={t('session.mode.video')}
          className={cn(
            'relative h-[34dvh] shrink-0 overflow-hidden bg-night text-white lg:h-auto lg:min-h-0',
            textOnly && 'hidden',
          )}
        >
          {/* biome-ignore lint/a11y/useMediaCaption: live call */}
          <video
            ref={call.remoteVideoRef}
            aria-label={
              role === 'doctor' ? t('session.patient') : t('session.doctor')
            }
            className={cn(
              'size-full object-contain',
              !call.hasRemoteVideo && 'invisible',
            )}
            playsInline
            autoPlay
          />

          {!call.hasRemoteVideo ? (
            <StageMessage>
              {call.phase === 'error' && call.error ? (
                <>
                  <p className="text-xl font-semibold leading-snug">
                    {t(`session.err.${call.error}`)}
                  </p>
                  <StageButton onClick={() => void call.reconnect()}>
                    {t('common.retry')}
                  </StageButton>
                  <StageButton onClick={() => void call.start(true)}>
                    {t('session.useSound')}
                  </StageButton>
                  <StageButton onClick={call.stop}>
                    {t('session.useText')}
                  </StageButton>
                </>
              ) : call.connected ? (
                <p className="text-xl font-semibold">
                  {t('session.remoteCameraOff', { name })}
                </p>
              ) : (
                <>
                  <p className="text-xl font-semibold leading-snug">
                    {call.phase === 'starting'
                      ? t('session.state.starting')
                      : t('session.state.waiting', { name })}
                  </p>
                  <p className="text-lg leading-snug">
                    {otherHasWritten
                      ? t('session.textingHint', { name })
                      : t('session.waitingHint')}
                  </p>
                </>
              )}
            </StageMessage>
          ) : null}

          <div
            className={cn(
              'absolute right-3 bottom-3 w-24 overflow-hidden rounded-md bg-[#3b1a26] outline-2 outline-white/70 sm:w-44',
              call.phase !== 'ready' && 'hidden',
            )}
          >
            <video
              ref={call.localVideoRef}
              aria-label={t('session.you')}
              className={cn(
                'aspect-[4/3] w-full scale-x-[-1] object-cover',
                !call.cameraOn && 'hidden',
              )}
              playsInline
              autoPlay
              muted
            />
            {!call.cameraOn ? (
              <p className="px-2 pt-3 text-center text-sm leading-tight">
                {t('session.cameraOff')}
              </p>
            ) : null}
            <div className="flex min-h-6 items-center justify-center px-2 py-1.5 text-center text-sm leading-tight">
              {call.muted ? (
                t('session.muted')
              ) : (
                <MicLevel stream={call.localStream} muted={call.muted} />
              )}
            </div>
          </div>

          {call.playPaused ? (
            <div className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-3 rounded-md bg-white p-3 text-foreground">
              <p>{t('session.playPaused')}</p>
              <Button onClick={call.resumePlayback}>
                <Play aria-hidden />
                {t('session.resume')}
              </Button>
            </div>
          ) : null}
        </section>

        <div
          className={cn(
            'flex min-h-0 flex-1 flex-col gap-3 p-3 sm:p-4 lg:border-l',
            textOnly && 'lg:mx-auto lg:w-full lg:max-w-6xl lg:border-0',
          )}
        >
          <div role="status" className="empty:hidden">
            {textOnly ? (
              <Notice>
                <p>{t('session.textHint')}</p>
                <Button
                  variant="outline"
                  onClick={() => void call.start(false)}
                >
                  {t('session.backToCall')}
                </Button>
              </Notice>
            ) : call.weak && call.connected ? (
              <Notice>
                <p>{t('session.weakHint')}</p>
                <div className="flex flex-wrap gap-2">
                  {call.cameraOn ? (
                    <Button
                      variant="outline"
                      onClick={() => void call.setCamera(false)}
                    >
                      {t('session.useSound')}
                    </Button>
                  ) : null}
                  <Button variant="outline" onClick={call.stop}>
                    {t('session.useText')}
                  </Button>
                </div>
              </Notice>
            ) : call.cameraFailed ? (
              <Notice>
                <p>{t('session.cameraRetry')}</p>
              </Notice>
            ) : null}
          </div>

          {panels.length > 1 ? (
            <div
              role="group"
              className="flex gap-1 lg:hidden"
              aria-label={t('session.messages')}
            >
              {panels.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={activePanel === id}
                  onClick={() => setPanel(id)}
                  className="min-h-11 flex-1 cursor-pointer rounded-md px-2 font-semibold leading-tight hover:bg-secondary aria-pressed:bg-secondary aria-pressed:text-primary"
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}

          <div
            className={cn(
              'flex min-h-0 flex-1 flex-col gap-5',
              textOnly &&
                panels.length > 1 &&
                'lg:grid lg:grid-cols-2 lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-10',
            )}
          >
            {role === 'doctor' ? (
              <section
                className={cn(
                  'max-h-full overflow-y-auto lg:max-h-56 lg:shrink-0 lg:rounded-md lg:bg-muted lg:p-4',
                  activePanel !== 'request' && 'max-lg:hidden',
                )}
              >
                <h2 className="pb-2 text-lg font-semibold">
                  {t('session.request')}
                </h2>
                <TriageDetails triage={session.triage} />
              </section>
            ) : null}
            <MessagesPanel
              sessionId={sessionId}
              role={role}
              className={cn(
                'flex-1',
                activePanel !== 'messages' && 'max-lg:hidden',
                textOnly &&
                  panels.length > 1 &&
                  'lg:col-start-1 lg:row-span-2 lg:row-start-1',
              )}
            />
            <NotesPanel
              sessionId={sessionId}
              readOnly={role !== 'doctor'}
              className={cn(
                'max-lg:flex-1 lg:shrink-0',
                role === 'doctor' ? 'lg:h-44' : 'lg:max-h-44',
                textOnly && 'lg:h-auto lg:max-h-none',
                activePanel !== 'notes' && 'max-lg:hidden',
              )}
            />
          </div>
        </div>
      </main>

      <footer className="flex items-stretch justify-center gap-2 border-t p-2 sm:gap-3 sm:p-3">
        <ControlButton
          icon={call.muted ? MicOff : Mic}
          label={call.muted ? t('session.unmute') : t('session.mute')}
          active={call.muted}
          disabled={call.phase !== 'ready'}
          onClick={call.toggleMute}
        />
        <ControlButton
          icon={call.cameraOn ? Video : VideoOff}
          label={
            call.cameraBusy
              ? t('session.switching')
              : call.cameraOn
                ? t('session.cameraStop')
                : t('session.cameraStart')
          }
          active={call.phase === 'ready' && !call.cameraOn}
          disabled={call.phase !== 'ready' || call.cameraBusy}
          onClick={() => void call.setCamera(!call.cameraOn)}
        />
        <ControlButton
          icon={RefreshCw}
          label={t('session.reconnect')}
          disabled={call.phase === 'starting'}
          onClick={() => void call.reconnect()}
        />
        <Button
          variant="destructive"
          onClick={() => setConfirmEnd(true)}
          className="min-h-16 flex-1 flex-col gap-1 px-2 leading-tight sm:min-w-36 sm:flex-none"
        >
          <PhoneOff className="size-6" aria-hidden />
          {t('session.end')}
        </Button>
      </footer>

      <TerminalDialog
        open={showTerminal}
        onClose={() => setShowTerminal(false)}
        sessionId={sessionId}
      />
      <Modal
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        title={t('session.endTitle')}
      >
        <p className="text-lg">{t('session.endBody')}</p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            onClick={() => setConfirmEnd(false)}
          >
            {t('session.endCancel')}
          </Button>
          <Button
            variant="destructive"
            size="lg"
            className="flex-1"
            onClick={endVisit}
          >
            {t('session.end')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function StageMessage({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 grid content-center justify-items-center overflow-y-auto p-5 text-center max-sm:justify-items-start max-sm:pr-32 max-sm:text-left">
      <div className="flex max-w-xl flex-wrap gap-3 sm:justify-center [&>p]:w-full">
        {children}
      </div>
    </div>
  );
}

function StageButton({
  onClick,
  children,
}: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-12 cursor-pointer rounded-md bg-white px-5 font-semibold text-foreground hover:bg-blush focus-visible:outline-white"
    >
      {children}
    </button>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-urgent-soft p-3 text-urgent">
      {children}
    </div>
  );
}

function ControlButton({
  icon: Icon,
  label,
  active,
  disabled,
  onClick,
}: {
  icon: typeof Mic;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant={active ? 'default' : 'secondary'}
      disabled={disabled}
      onClick={onClick}
      className="min-h-16 flex-1 flex-col gap-1 px-2 leading-tight sm:min-w-36 sm:flex-none"
    >
      <Icon className="size-6" aria-hidden />
      {label}
    </Button>
  );
}
