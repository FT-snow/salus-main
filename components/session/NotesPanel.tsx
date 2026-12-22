'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useLanguage } from '@/components/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type Status = 'idle' | 'unsaved' | 'saving' | 'saved' | 'failed';

const AUTOSAVE_MS = 1000;

type Props = {
  sessionId: string;
  readOnly?: boolean;
  className?: string;
};

export function NotesPanel({ sessionId, readOnly = false, className }: Props) {
  const { t, lang } = useLanguage();
  const storageKey = `salus:session:${sessionId}:notes`;
  const serverNotes = useQuery(api.index.getNotes, { sessionId });
  const saveNotes = useMutation(api.index.upsertNotes);
  // null until the doctor types: before that the server copy is shown.
  const [draft, setDraft] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const unsavedRef = useRef<string | null>(null);

  useEffect(() => {
    if (readOnly) return;
    try {
      const unsent = localStorage.getItem(storageKey);
      if (unsent) {
        setDraft(unsent);
        unsavedRef.current = unsent;
        setStatus('unsaved');
      }
    } catch {}
  }, [readOnly, storageKey]);

  const save = useCallback(async () => {
    const body = unsavedRef.current;
    if (body === null) return;
    setStatus('saving');
    try {
      await saveNotes({ sessionId, body });
      if (unsavedRef.current !== body) return;
      unsavedRef.current = null;
      try {
        localStorage.removeItem(storageKey);
      } catch {}
      setSavedAt(new Date());
      setStatus('saved');
    } catch {
      setStatus('failed');
    }
  }, [saveNotes, sessionId, storageKey]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: restarts the timer on every edit
  useEffect(() => {
    if (status !== 'unsaved') return;
    const timer = setTimeout(() => void save(), AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [draft, status, save]);

  useEffect(() => {
    return () => void save();
  }, [save]);

  function edit(value: string) {
    setDraft(value);
    unsavedRef.current = value;
    setStatus('unsaved');
    try {
      localStorage.setItem(storageKey, value);
    } catch {}
  }

  const value = draft ?? serverNotes?.body ?? '';

  if (readOnly) {
    if (!value.trim()) return null;
    return (
      <section className={cn('min-h-0 overflow-y-auto', className)}>
        <h2 className="pb-1 text-lg font-semibold">{t('summary.notes')}</h2>
        <p className="whitespace-pre-wrap text-lg [overflow-wrap:anywhere]">
          {value}
        </p>
      </section>
    );
  }

  return (
    <section className={cn('flex min-h-0 flex-col gap-2', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <label htmlFor="notes" className="text-lg font-semibold">
          {t('session.notes')}
        </label>
        <p
          role="status"
          className={cn(
            'text-sm',
            status === 'failed' ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {status === 'saving' ? t('session.notesSaving') : null}
          {status === 'unsaved' ? t('session.notesUnsaved') : null}
          {status === 'failed' ? t('session.notesFailed') : null}
          {status === 'saved' && savedAt
            ? t('session.notesSaved', {
                time: savedAt.toLocaleTimeString(lang, {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              })
            : null}
        </p>
      </div>
      <Textarea
        id="notes"
        aria-describedby="notes-hint"
        placeholder={t('session.notesPlaceholder')}
        value={value}
        disabled={serverNotes === undefined}
        onChange={(e) => edit(e.target.value)}
        className="min-h-20 flex-1 resize-none [field-sizing:fixed]"
      />
      <div className="flex items-center justify-between gap-3">
        <p id="notes-hint" className="text-sm text-muted-foreground">
          {t('session.notesHint')}
        </p>
        {status === 'failed' ? (
          <Button variant="outline" onClick={() => void save()}>
            {t('common.retry')}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
