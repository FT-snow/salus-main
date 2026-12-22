'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from 'convex/react';
import { Loader2, Phone } from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { AppHeader } from '@/components/AppHeader';
import {
  ConnectionNotice,
  useServerConnection,
} from '@/components/ConnectionNotice';
import { useLanguage } from '@/components/LanguageProvider';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { generateSessionId } from '@/lib/triage';

const NUMBERS = ['112', '911', '999'] as const;

export default function EmergencyPage() {
  const router = useRouter();
  const { t, lang } = useLanguage();
  const { connected } = useServerConnection();
  const enqueue = useMutation(api.index.enqueueSession);
  const [details, setDetails] = useState('');
  const [joining, setJoining] = useState(false);
  const [failed, setFailed] = useState(false);
  const sessionIdRef = useRef<string | null>(null);

  async function join(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (joining) return;
    setJoining(true);
    setFailed(false);
    sessionIdRef.current ??= generateSessionId();
    const sessionId = sessionIdRef.current;
    try {
      await enqueue({
        sessionId,
        triage: {
          category: 'general',
          urgency: 'emergency',
          language: lang,
          symptoms: details.trim() || t('emergency.assistanceRequested'),
        },
      });
      router.replace(`/session/${sessionId}/waiting?role=patient&lang=${lang}`);
    } catch {
      setFailed(true);
      setJoining(false);
    }
  }

  return (
    <>
      <AppHeader />
      <main id="main">
        <section className="bg-emergency text-white">
          <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
            <h1 className="text-4xl font-semibold leading-none sm:text-6xl">
              {t('emergency.title')}
            </h1>
            <p className="mt-5 max-w-2xl text-xl leading-snug">
              {t('emergency.body')}
            </p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-3">
              {NUMBERS.map((number) => (
                <li key={number}>
                  <a
                    href={`tel:${number}`}
                    className="flex h-full min-h-14 items-center gap-3 rounded-md bg-white p-4 text-emergency hover:bg-emergency-soft focus-visible:outline-white"
                  >
                    <Phone className="size-6 shrink-0" aria-hidden />
                    <span>
                      <span className="block text-xl font-semibold leading-tight">
                        {t('emergency.call', { number })}
                      </span>
                      <span className="block leading-snug">
                        {t(`emergency.where${number}`)}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-5">{t('emergency.other')}</p>
          </div>
        </section>

        <ConnectionNotice />
        <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <h2 className="text-2xl font-semibold leading-tight">
            {t('emergency.queueTitle')}
          </h2>
          <p className="mt-3 text-lg">{t('emergency.queueBody')}</p>
          <form onSubmit={join} className="mt-6 grid gap-4">
            <div className="grid gap-2">
              <label htmlFor="details" className="text-lg font-semibold">
                {t('emergency.details')}
              </label>
              <Textarea
                id="details"
                rows={3}
                className="text-lg"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>
            <div role="status">
              {joining && !connected ? (
                <p className="rounded-md bg-urgent-soft p-4 text-urgent">
                  {t('patient.sendingOffline')}
                </p>
              ) : null}
              {failed ? (
                <p className="rounded-md bg-emergency-soft p-4 font-semibold text-destructive">
                  {t('emergency.failed')}
                </p>
              ) : null}
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={joining}
              className="justify-self-start max-sm:w-full"
            >
              {joining ? (
                <Loader2 className="size-5 animate-spin" aria-hidden />
              ) : null}
              {joining ? t('emergency.joining') : t('emergency.join')}
            </Button>
          </form>
        </section>
      </main>
    </>
  );
}
