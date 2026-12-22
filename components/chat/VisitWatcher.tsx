'use client';

import Link from 'next/link';
import { useQuery } from 'convex/react';
import { ConvexClientProvider } from '@/app/ConvexClientProvider';
import { useLanguage } from '@/components/LanguageProvider';
import { api } from '@/convex/_generated/api';

type Props = { sessionId: string; role: string };

function Watcher({ sessionId, role }: Props) {
  const { t, lang } = useLanguage();
  const session = useQuery(api.index.getSession, { sessionId });
  const opened =
    session?.status === 'claimed' || session?.status === 'in_call';

  return (
    <div role="alert">
      {opened ? (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-primary px-4 py-3 text-white sm:px-6">
          <p className="text-lg font-semibold">{t('chat.doctorReady')}</p>
          <Link
            href={`/session/${sessionId}?role=${role}&lang=${lang}`}
            className="inline-flex min-h-11 items-center rounded-md bg-white px-4 font-semibold text-primary hover:bg-blush focus-visible:outline-white"
          >
            {t('waiting.openNow')}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export function VisitWatcher(props: Props) {
  return (
    <ConvexClientProvider>
      <Watcher {...props} />
    </ConvexClientProvider>
  );
}
