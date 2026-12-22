'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { AppHeader } from '@/components/AppHeader';
import { ConnectionNotice } from '@/components/ConnectionNotice';
import { useLanguage } from '@/components/LanguageProvider';
import { LogoutButton } from '@/components/LogoutButton';
import { UrgencyTag } from '@/components/UrgencyTag';
import { VisitMessage } from '@/components/VisitMessage';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';
import { URGENCIES } from '@/lib/triage';

export default function DoctorPortalPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const { data: session, isPending } = authClient.useSession();
  const signedIn = Boolean(session?.user);
  const queue = useQuery(api.index.listQueue, signedIn ? {} : 'skip');

  useEffect(() => {
    if (!isPending && !signedIn) router.replace('/doctor/login');
  }, [isPending, signedIn, router]);

  if (!session?.user) return <VisitMessage title={t('common.loading')} busy />;

  return (
    <>
      <AppHeader homeHref="/doctor">
        <LogoutButton />
      </AppHeader>
      <ConnectionNotice />
      <main id="main" className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6">
        <h1 className="text-3xl font-semibold leading-tight">
          {t('doctor.portal')}
        </h1>
        <p className="mt-1 text-lg text-muted-foreground">
          {t('doctor.signedInAs', {
            name: session.user.name || session.user.email,
          })}
        </p>

        <section className="mt-10 rounded-md bg-muted p-5 sm:p-8">
          <h2 className="text-xl font-semibold">{t('doctor.waitingNow')}</h2>
          <dl
            className="mt-5 grid grid-cols-3 gap-4"
            aria-busy={queue === undefined}
          >
            {URGENCIES.map((urgency) => (
              <div key={urgency} className="flex flex-col-reverse justify-end">
                <dt>
                  <UrgencyTag urgency={urgency} />
                </dt>
                <dd className="mb-1 text-4xl font-semibold leading-none tabular-nums">
                  {queue === undefined ? (
                    <span className="inline-block h-9 w-8 rounded bg-accent" />
                  ) : (
                    queue.filter((s) => s.triage.urgency === urgency).length
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <Button asChild size="lg" className="mt-8 max-sm:w-full">
            <Link href="/doctor/queue">{t('doctor.goToQueue')}</Link>
          </Button>
        </section>
      </main>
    </>
  );
}
