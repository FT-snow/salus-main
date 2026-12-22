'use client';

import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { useLanguage } from '@/components/LanguageProvider';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <>
      <AppHeader />
      <main
        id="main"
        className="mx-auto grid max-w-2xl gap-5 px-4 py-16 sm:px-6"
      >
        <h1 className="text-3xl font-semibold leading-tight">
          {t('error.notFoundTitle')}
        </h1>
        <p className="text-lg">{t('error.notFoundBody')}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/patient">{t('landing.start')}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">{t('common.home')}</Link>
          </Button>
        </div>
      </main>
    </>
  );
}
