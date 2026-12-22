'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { Send } from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { useLanguage } from '@/components/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type Role = 'patient' | 'doctor';
type Pending = { id: number; text: string; failed: boolean };

let nextPendingId = 0;

export function MessagesPanel({
  sessionId,
  role,
  className,
}: { sessionId: string; role: Role; className?: string }) {
  const { t } = useLanguage();
  const messages = useQuery(api.index.listMessages, { sessionId });
  const sendMessage = useMutation(api.index.sendMessage);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<Pending[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  const count = (messages?.length ?? 0) + pending.length;
  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls on every new message
  useEffect(() => {
    const list = listRef.current;
    list?.scrollTo({ top: list.scrollHeight });
  }, [count]);

  async function deliver(item: Pending) {
    setPending((all) => [
      ...all.filter((p) => p.id !== item.id),
      { ...item, failed: false },
    ]);
    try {
      await sendMessage({ sessionId, sender: role, text: item.text });
      setPending((all) => all.filter((p) => p.id !== item.id));
    } catch {
      setPending((all) =>
        all.map((p) => (p.id === item.id ? { ...p, failed: true } : p)),
      );
    }
  }

  function send() {
    const text = draft.trim();
    if (!text) return;
    nextPendingId += 1;
    void deliver({ id: nextPendingId, text, failed: false });
    setDraft('');
  }

  const bubble = 'max-w-[85%] rounded-md px-3.5 py-2.5 text-lg leading-snug';

  return (
    <section
      aria-labelledby="messages-title"
      className={cn('flex min-h-0 flex-col', className)}
    >
      <h2 id="messages-title" className="pb-2 text-lg font-semibold">
        {t('session.messages')}
      </h2>
      <div
        ref={listRef}
        role="log"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable region
        tabIndex={0}
        aria-labelledby="messages-title"
        className="min-h-0 flex-1 overflow-y-auto"
      >
        {messages === undefined ? (
          <p className="text-muted-foreground">{t('common.loading')}</p>
        ) : count === 0 ? (
          <p className="text-muted-foreground">{t('session.noMessages')}</p>
        ) : (
          <ol className="grid gap-3 pb-2">
            {messages.map((m) => {
              const own = m.sender === role;
              return (
                <li
                  key={m._id}
                  className={cn('grid', own && 'justify-items-end')}
                >
                  <span className="text-sm text-muted-foreground">
                    {own
                      ? t('session.you')
                      : m.sender === 'doctor'
                        ? t('session.doctor')
                        : t('session.patient')}
                  </span>
                  <p
                    className={cn(
                      bubble,
                      'whitespace-pre-wrap [overflow-wrap:anywhere]',
                      own ? 'bg-primary text-white' : 'bg-secondary',
                    )}
                  >
                    {m.text}
                  </p>
                </li>
              );
            })}
            {pending.map((p) => (
              <li key={p.id} className="grid justify-items-end">
                <span
                  className={cn(
                    'text-sm',
                    p.failed ? 'text-destructive' : 'text-muted-foreground',
                  )}
                >
                  {p.failed ? t('session.notSent') : t('session.sending')}
                </span>
                <p
                  className={cn(
                    bubble,
                    'whitespace-pre-wrap border border-primary [overflow-wrap:anywhere]',
                  )}
                >
                  {p.text}
                </p>
                {p.failed ? (
                  <Button variant="link" onClick={() => void deliver(p)}>
                    {t('common.retry')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </div>
      <form
        className="flex items-end gap-2 pt-3"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          send();
        }}
      >
        <Textarea
          rows={1}
          aria-label={t('session.typeMessage')}
          placeholder={t('session.typeMessage')}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              send();
            }
          }}
          className="max-h-32 min-h-12 resize-none text-lg"
        />
        <Button
          type="submit"
          size="icon"
          aria-label={t('session.send')}
          className="size-12"
        >
          <Send className="size-5" aria-hidden />
        </Button>
      </form>
    </section>
  );
}
