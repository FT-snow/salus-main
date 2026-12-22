'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { AppHeader } from '@/components/AppHeader';
import {
  ConnectionNotice,
  useServerConnection,
} from '@/components/ConnectionNotice';
import { CopyButton } from '@/components/CopyButton';
import { useLanguage } from '@/components/LanguageProvider';
import { TriageDetails } from '@/components/TriageDetails';
import { VisitMessage } from '@/components/VisitMessage';
import { Button } from '@/components/ui/button';

export default function WaitingRoomPage() {
  const { id: sessionId } = useParams<{ id: string }>();
  const router = useRouter();
  const { t, lang } = useLanguage();
  const role =
    useSearchParams().get('role') === 'doctor' ? 'doctor' : 'patient';
  const session = useQuery(api.index.getSession, { sessionId });
  const { connected } = useServerConnection();

  const visitHref = `/session/${sessionId}?role=${role}&lang=${lang}`;
  const opened = session?.status === 'claimed' || session?.status === 'in_call';

  useEffect(() => {
    if (opened) router.replace(visitHref);
  }, [opened, router, visitHref]);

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
  if (session.status === 'ended') {
    return (
      <VisitMessage
        title={t('waiting.endedTitle')}
        body={t('waiting.endedBody')}
      >
        <Button asChild size="lg">
          <Link
            href={`/session/${sessionId}/summary?role=${role}&lang=${lang}`}
          >
            {t('session.openSummary')}
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/patient">{t('summary.new')}</Link>
        </Button>
      </VisitMessage>
    );
  }
  if (opened) {
    return (
      <VisitMessage title={t('waiting.opening')} busy>
        <Button asChild size="lg">
          <Link href={visitHref}>{t('waiting.openNow')}</Link>
        </Button>
      </VisitMessage>
    );
  }

  return (
    <>
      <AppHeader />
      <ConnectionNotice />
      <main id="main">
        <section className="bg-wine text-white">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
            <h1 className="text-4xl font-semibold leading-none sm:text-5xl">
              {t('waiting.title')}
            </h1>
            <p className="mt-4 max-w-2xl text-xl leading-snug">
              {t('waiting.keepOpen')}
            </p>
            <div className="mt-8 grid gap-x-10 gap-y-5 md:grid-cols-3">
              <p className="text-lg font-semibold leading-snug">
                {t('waiting.notOpened')}
              </p>
              <p className="text-lg leading-snug">{t('waiting.unknown')}</p>
              <p className="text-lg leading-snug">{t('waiting.order')}</p>
            </div>
            <p role="status" className="mt-8 flex items-center gap-2.5">
              <span
                aria-hidden
                className={`size-3 rounded-full ${connected ? 'bg-[#8fe0b4]' : 'border-2 border-white'}`}
              />
              {connected ? t('common.live') : t('common.notLive')}
            </p>
          </div>
        </section>

        <section className="bg-emergency-soft">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
            <h2 className="text-lg font-semibold">{t('waiting.worse')}</h2>
            <Button asChild variant="destructive">
              <Link href="/emergency">{t('waiting.worseLink')}</Link>
            </Button>
          </div>
        </section>

        <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-12 px-4 py-10 sm:px-6 md:grid-cols-2">
          <div className="grid content-start gap-12">
            <section>
              <h2 className="mb-4 text-2xl font-semibold">
                {t('waiting.requestTitle')}
              </h2>
              <TriageDetails triage={session.triage} />
            </section>
            <section>
              <h2 className="text-2xl font-semibold">
                {t('waiting.codeTitle')}
              </h2>
              <p className="mt-2">{t('waiting.codeBody')}</p>
              <CopyButton
                className="mt-4"
                label={t('waiting.copyLink')}
                getValue={() => window.location.href}
              />
              <p className="mt-4 text-muted-foreground">
                {t('waiting.code')}:{' '}
                <span className="font-semibold text-foreground [overflow-wrap:anywhere]">
                  {sessionId}
                </span>
              </p>
            </section>
          </div>

          <section>
            <h2 className="mb-4 text-2xl font-semibold">
              {t('waiting.readyTitle')}
            </h2>
            <ul className="grid list-disc gap-3 pl-5 text-lg marker:text-primary">
              <li>{t('waiting.ready1')}</li>
              <li>{t('waiting.ready2')}</li>
              <li>{t('waiting.ready3')}</li>
            </ul>
            <div className="mt-8 rounded-md bg-secondary p-5">
              <Button asChild variant="outline">
                <Link
                  prefetch={false}
                  href={`/chat?sessionId=${sessionId}&role=${role}&lang=${lang}`}
                >
                  {t('waiting.openAiChat')}
                </Link>
              </Button>
              <p className="mt-3">{t('waiting.aiNote')}</p>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
