'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { AppHeader } from '@/components/AppHeader';
import { ConnectionNotice } from '@/components/ConnectionNotice';
import { useLanguage } from '@/components/LanguageProvider';
import { TriageDetails } from '@/components/TriageDetails';
import { VisitMessage } from '@/components/VisitMessage';
import { Button } from '@/components/ui/button';

export default function SummaryPage() {
  const { id: sessionId } = useParams<{ id: string }>();
  const { t, lang } = useLanguage();
  const role =
    useSearchParams().get('role') === 'doctor' ? 'doctor' : 'patient';
  const session = useQuery(api.index.getSession, { sessionId });
  const notes = useQuery(api.index.getNotes, { sessionId });
  const messages = useQuery(api.index.listMessages, { sessionId });

  if (session === undefined) {
    return <VisitMessage title={t('waiting.loading')} busy />;
  }
  if (session === null) {
    return (
      <VisitMessage
        title={t('waiting.missingTitle')}
        body={t('waiting.missingBody')}
      >
        <Button asChild size="lg">
          <Link href="/patient">{t('landing.start')}</Link>
        </Button>
      </VisitMessage>
    );
  }

  return (
    <>
      <AppHeader />
      <ConnectionNotice />
      <main id="main" className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6">
        <h1 className="text-4xl font-semibold leading-tight">
          {t('summary.title')}
        </h1>
        <p className="mt-1 text-muted-foreground [overflow-wrap:anywhere]">
          {t('waiting.code')}: {sessionId}
        </p>

        {session.status !== 'ended' ? (
          <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md bg-urgent-soft p-4 text-urgent">
            <p className="text-lg font-semibold">{t('summary.stillOpen')}</p>
            <Button asChild variant="outline">
              <Link href={`/session/${sessionId}?role=${role}&lang=${lang}`}>
                {t('summary.return')}
              </Link>
            </Button>
          </div>
        ) : null}

        <section className="mt-10">
          <h2 className="text-2xl font-semibold">{t('summary.notes')}</h2>
          <div className="mt-3 rounded-md bg-secondary p-5">
            {notes === undefined ? (
              <p>{t('common.loading')}</p>
            ) : notes?.body.trim() ? (
              <p className="whitespace-pre-wrap text-lg [overflow-wrap:anywhere]">
                {notes.body}
              </p>
            ) : (
              <p className="text-lg">{t('summary.noNotes')}</p>
            )}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-semibold">
            {t('summary.request')}
          </h2>
          <TriageDetails triage={session.triage} />
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-semibold">{t('summary.messages')}</h2>
          {messages === undefined ? (
            <p className="mt-3">{t('common.loading')}</p>
          ) : messages.length === 0 ? (
            <p className="mt-3 text-lg">{t('summary.noMessages')}</p>
          ) : (
            <ol className="mt-3 grid gap-3">
              {messages.map((m) => (
                <li key={m._id} className="text-lg">
                  <span className="font-semibold">
                    {m.sender === 'doctor'
                      ? t('session.doctor')
                      : t('session.patient')}
                  </span>
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {m.text}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {role === 'patient' ? (
          <p className="mt-10 text-lg">{t('summary.keep')}</p>
        ) : null}

        <div className="no-print mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => window.print()}>
            {t('summary.print')}
          </Button>
          <Button asChild size="lg" variant="outline">
            {role === 'doctor' ? (
              <Link href="/doctor/queue">{t('summary.queue')}</Link>
            ) : (
              <Link href="/patient">{t('summary.new')}</Link>
            )}
          </Button>
        </div>
      </main>
    </>
  );
}
