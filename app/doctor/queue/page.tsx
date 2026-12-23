'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useConvex, useMutation, useQuery } from 'convex/react';
import { Loader2 } from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { AppHeader } from '@/components/AppHeader';
import { ConnectionNotice } from '@/components/ConnectionNotice';
import { useLanguage } from '@/components/LanguageProvider';
import { LogoutButton } from '@/components/LogoutButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authClient } from '@/lib/auth-client';
import {
  categoryLabel,
  languageLabel,
  URGENCIES,
  type Urgency,
} from '@/lib/triage';
import { cn } from '@/lib/utils';

const HEADING_TONES: Record<Urgency, string> = {
  emergency: 'bg-emergency text-white',
  urgent: 'bg-urgent-soft text-urgent',
  routine: 'bg-secondary text-secondary-foreground',
};

export default function DoctorQueuePage() {
  const { t, lang } = useLanguage();
  const router = useRouter();
  const convex = useConvex();
  const { data: session, isPending } = authClient.useSession();
  const [filter, setFilter] = useState<'all' | Urgency>('all');
  const [search, setSearch] = useState('');
  const [claiming, setClaiming] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<
    'doctor.claimGone' | 'doctor.claimFailed' | null
  >(null);

  const queue = useQuery(api.index.listQueue, {});
  const claim = useMutation(api.index.claimSession);

  const counts = useMemo(() => {
    const result = {
      all: queue?.length ?? 0,
      emergency: 0,
      urgent: 0,
      routine: 0,
    };
    for (const item of queue ?? []) result[item.triage.urgency] += 1;
    return result;
  }, [queue]);

  // listQueue returns the oldest request first, so each group keeps that order.
  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    return URGENCIES.filter((u) => filter === 'all' || u === filter)
      .map((urgency) => ({
        urgency,
        items: (queue ?? []).filter(
          (s) =>
            s.triage.urgency === urgency &&
            (query === '' ||
              s.sessionId.includes(query) ||
              s.triage.symptoms.toLowerCase().includes(query)),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [queue, filter, search]);

  async function openVisit(sessionId: string) {
    if (claiming) return;
    setClaiming(sessionId);
    setClaimError(null);
    try {
      const current = await convex.query(api.index.getSession, { sessionId });
      const claimed =
        current?.status === 'waiting' &&
        (await claim({ sessionId, doctorId: 'doctor-local' }));
      if (!claimed) {
        setClaimError('doctor.claimGone');
        setClaiming(null);
        return;
      }
      router.push(`/session/${sessionId}?role=doctor&lang=${lang}`);
    } catch {
      setClaimError('doctor.claimFailed');
      setClaiming(null);
    }
  }

  return (
    <>
      <AppHeader homeHref="/doctor">
        {session?.user ? (
          <LogoutButton />
        ) : isPending ? null : (
          <Button asChild variant="outline">
            <Link href="/doctor/login">{t('doctor.loginCta')}</Link>
          </Button>
        )}
      </AppHeader>
      <ConnectionNotice />
      <main id="main" className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <h1 className="text-3xl font-semibold leading-tight">
          {t('doctor.queue')}
        </h1>
        <p role="status" className="mt-1 text-lg text-muted-foreground">
          {queue === undefined
            ? t('common.loading')
            : queue.length === 0
              ? t('doctor.queueEmptyLine')
              : t('doctor.queueLine', { count: queue.length })}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <fieldset className="flex flex-wrap gap-2 max-sm:grid max-sm:w-full max-sm:grid-cols-2">
            <legend className="sr-only">{t('doctor.filter')}</legend>
            {(['all', ...URGENCIES] as const).map((value) => (
              <label
                key={value}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-input px-3 font-semibold hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring max-sm:flex-1 max-sm:justify-center"
              >
                <input
                  type="radio"
                  name="urgency"
                  className="sr-only"
                  checked={filter === value}
                  onChange={() => setFilter(value)}
                />
                {value === 'all' ? t('doctor.all') : t(`urgency.${value}`)}
                <span className="tabular-nums">{counts[value]}</span>
              </label>
            ))}
          </fieldset>
          <Input
            type="search"
            aria-label={t('doctor.search')}
            placeholder={t('doctor.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 placeholder:text-muted-foreground sm:ml-auto sm:w-80"
          />
        </div>

        <div role="alert">
          {claimError ? (
            <p className="mt-4 rounded-md bg-emergency-soft p-4 font-semibold text-destructive">
              {t(claimError)}
            </p>
          ) : null}
        </div>

        {queue === undefined ? (
          <div className="mt-8 grid gap-3" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 rounded-md bg-muted" />
            ))}
          </div>
        ) : queue.length === 0 ? (
          <p className="mt-8 rounded-md bg-muted p-8 text-lg">
            {t('doctor.noQueue')}
          </p>
        ) : groups.length === 0 ? (
          <div className="mt-8 grid justify-items-start gap-4 rounded-md bg-muted p-8">
            <p className="text-lg">{t('doctor.noMatch')}</p>
            <Button
              variant="outline"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
            >
              {t('doctor.clear')}
            </Button>
          </div>
        ) : null}

        {groups.map(({ urgency, items }) => (
          <section key={urgency} className="mt-8">
            <h2
              className={cn(
                'flex items-center justify-between rounded-md px-4 py-2 text-lg font-semibold',
                HEADING_TONES[urgency],
              )}
            >
              {t(`urgency.${urgency}`)}
              <span className="tabular-nums">{items.length}</span>
            </h2>
            <ul className="divide-y">
              {items.map(({ sessionId, triage }) => (
                <li
                  key={sessionId}
                  className="grid items-center gap-x-6 gap-y-3 px-4 py-4 hover:bg-muted md:grid-cols-[minmax(0,1fr)_11rem_auto]"
                >
                  <p
                    lang={triage.language}
                    className="line-clamp-3 text-lg leading-snug [overflow-wrap:anywhere]"
                  >
                    {triage.symptoms}
                  </p>
                  <div className="leading-snug max-md:flex max-md:flex-wrap max-md:gap-x-4">
                    <p className="font-semibold">
                      {categoryLabel(t, triage.category)}
                    </p>
                    <p>{languageLabel(triage.language)}</p>
                    <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                      {sessionId}
                    </p>
                  </div>
                  <Button
                    variant={urgency === 'routine' ? 'outline' : 'default'}
                    disabled={claiming !== null}
                    onClick={() => void openVisit(sessionId)}
                    className="max-md:w-full md:min-w-40"
                  >
                    {claiming === sessionId ? (
                      <Loader2 className="animate-spin" aria-hidden />
                    ) : null}
                    {claiming === sessionId
                      ? t('doctor.claiming')
                      : t('doctor.claimJoin')}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
