'use client';

import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { useLanguage } from '@/components/LanguageProvider';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useLanguage();
  return (
    <>
      <AppHeader />
      <main
        id="main"
        className="mx-auto grid max-w-2xl gap-5 px-4 py-16 sm:px-6"
      >
        <h1 className="text-3xl font-semibold leading-tight">
          {t('error.title')}
        </h1>
        <p className="text-lg">{t('error.body')}</p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={reset}>
            {t('common.retry')}
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">{t('common.home')}</Link>
          </Button>
          <Button asChild size="lg" variant="destructive">
            <Link href="/emergency">{t('waiting.worseLink')}</Link>
          </Button>
        </div>
      </main>
    </>
  );
}
