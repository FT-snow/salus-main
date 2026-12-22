'use client';

import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { ArrowLeft, Plus, RefreshCw, Send, Square } from 'lucide-react';
import { AppHeader } from '@/components/AppHeader';
import { RichText } from '@/components/chat/RichText';
import { CopyButton } from '@/components/CopyButton';
import { useLanguage } from '@/components/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useOnline } from '@/hooks/use-online';

// Only patients who come from the queue need the live connection.
const VisitWatcher = dynamic(
  () => import('@/components/chat/VisitWatcher').then((m) => m.VisitWatcher),
  { ssr: false },
);

const DEFAULT_MODEL =
  process.env.NEXT_PUBLIC_AI_MODEL || 'meta-llama/llama-3.1-8b-instruct';
const AVAILABLE_MODELS: Array<{ id: string; label: string }> = [
  { id: DEFAULT_MODEL, label: 'YBot 1' },
  { id: 'openai/gpt-4o-mini', label: 'YBot 2' },
];

const transport = new DefaultChatTransport({ api: '/api/ai/chat' });

function ChatPageContent({ onNewChat }: { onNewChat: () => void }) {
  const { t, lang } = useLanguage();
  const online = useOnline();
  const searchParams = useSearchParams();
  const role = searchParams.get('role') === 'doctor' ? 'doctor' : 'patient';
  const sessionId = searchParams.get('sessionId');

  const [input, setInput] = useState('');
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, regenerate, stop, error } = useChat({
    transport,
  });
  const busy = status === 'submitted' || status === 'streaming';
  const lastMessage = messages.at(-1);
  const options = { body: { model, language: lang } };

  // biome-ignore lint/correctness/useExhaustiveDependencies: follows new content
  useEffect(() => {
    if (messages.length > 0) endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, status]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    void sendMessage({ text: trimmed }, options);
    setInput('');
    inputRef.current?.focus();
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      {sessionId ? <VisitWatcher sessionId={sessionId} role={role} /> : null}

      <main
        id="main"
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-6 sm:px-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold leading-tight">
            {t('chat.title')}
          </h1>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              {sessionId ? (
                <Link
                  href={`/session/${sessionId}/waiting?role=${role}&lang=${lang}`}
                >
                  <ArrowLeft aria-hidden />
                  {t('chat.back')}
                </Link>
              ) : (
                <Link href="/">
                  <ArrowLeft aria-hidden />
                  {t('common.home')}
                </Link>
              )}
            </Button>
            {messages.length > 0 ? (
              <Button variant="outline" onClick={onNewChat}>
                <Plus aria-hidden />
                {t('chat.new')}
              </Button>
            ) : null}
          </div>
        </div>
        <p className="mt-4 rounded-md bg-urgent-soft p-4 text-urgent">
          {t('chat.limits')}
        </p>

        {messages.length === 0 ? (
          <section className="my-8">
            <h2 className="text-2xl font-semibold">{t('chat.empty')}</h2>
            <p className="mt-1 text-lg">{t('chat.emptyBody')}</p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {(['1', '2', '3', '4'] as const).map((n) => (
                <li key={n}>
                  <button
                    type="button"
                    onClick={() => send(t(`chat.suggestion.${n}`))}
                    className="h-full min-h-14 w-full cursor-pointer rounded-md bg-secondary p-4 text-left text-lg leading-snug hover:bg-accent"
                  >
                    {t(`chat.suggestion.${n}`)}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <ol className="my-6 grid flex-1 content-start gap-6" aria-live="polite">
          {messages.map((message) => {
            const text = message.parts
              .filter((p) => p.type === 'text')
              .map((p) => p.text)
              .join('');
            const reasoning = message.parts
              .filter((p) => p.type === 'reasoning')
              .map((p) => p.text)
              .join('');
            const sources = message.parts.filter(
              (p) => p.type === 'source-url',
            );
            const own = message.role === 'user';
            if (!text && !reasoning) return null;

            return (
              <li key={message.id} className={own ? 'justify-self-end' : ''}>
                <p className="mb-1 text-sm text-muted-foreground">
                  {own ? t('chat.you') : t('chat.title')}
                </p>
                <div
                  className={
                    own
                      ? 'max-w-xl rounded-md bg-primary px-4 py-3 text-lg text-white'
                      : 'text-lg'
                  }
                >
                  {own ? (
                    <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                      {text}
                    </p>
                  ) : (
                    <RichText>{text}</RichText>
                  )}
                </div>
                {reasoning ? (
                  <details className="mt-2">
                    <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-primary underline underline-offset-4">
                      {t('chat.reasoning')}
                    </summary>
                    <div className="rounded-md bg-muted p-4">
                      <RichText>{reasoning}</RichText>
                    </div>
                  </details>
                ) : null}
                {sources.length > 0 ? (
                  <div className="mt-2">
                    <p className="font-semibold">{t('chat.sources')}</p>
                    <ul>
                      {sources.map((s) => (
                        <li key={s.sourceId}>
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 [overflow-wrap:anywhere]"
                          >
                            {s.title ?? s.url}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {!own && text && !busy && message.id === lastMessage?.id ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <CopyButton label={t('chat.copy')} getValue={() => text} />
                    <Button
                      variant="outline"
                      onClick={() => void regenerate(options)}
                    >
                      <RefreshCw aria-hidden />
                      {t('chat.retry')}
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
          {status === 'submitted' ? (
            <li className="text-lg text-muted-foreground">
              {t('chat.thinking')}
            </li>
          ) : null}
        </ol>

        <div role="alert">
          {error ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-emergency-soft p-4 text-destructive">
              <p className="text-lg font-semibold">
                {online ? t('chat.error') : t('common.offline')}
              </p>
              <Button
                variant="outline"
                onClick={() => void regenerate(options)}
              >
                {t('common.retry')}
              </Button>
            </div>
          ) : null}
        </div>
        <div ref={endRef} />

        <form
          className="sticky bottom-0 bg-background pb-4 pt-2"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            send(input);
          }}
        >
          <div className="flex items-end gap-2">
            <Textarea
              ref={inputRef}
              rows={1}
              aria-label={t('chat.placeholder')}
              placeholder={t('chat.placeholder')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e: KeyboardEvent) => {
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send(input);
                }
              }}
              className="max-h-40 min-h-12 resize-none text-lg"
            />
            {busy ? (
              <Button
                type="button"
                variant="secondary"
                className="min-h-12"
                onClick={() => void stop()}
              >
                <Square aria-hidden />
                {t('chat.stop')}
              </Button>
            ) : (
              <Button type="submit" className="min-h-12">
                <Send aria-hidden />
                {t('chat.send')}
              </Button>
            )}
          </div>
          <label className="mt-2 inline-flex min-h-11 items-center gap-2 text-muted-foreground">
            {t('chat.model')}
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="h-11 cursor-pointer rounded-md border border-input bg-background px-2 text-foreground"
            >
              {AVAILABLE_MODELS.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </form>
      </main>
    </div>
  );
}

export default function ChatPage() {
  const [chatKey, setChatKey] = useState(0);

  return (
    <Suspense fallback={<AppHeader />}>
      <ChatPageContent
        key={chatKey}
        onNewChat={() => setChatKey((k) => k + 1)}
      />
    </Suspense>
  );
}
