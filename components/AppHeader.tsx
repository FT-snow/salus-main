'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLanguage } from '@/components/LanguageProvider';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    // A 3 KB static file: it must not depend on the image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/salus-logo.png"
      alt="Salus"
      width={264}
      height={92}
      className={cn('h-10 w-auto', className)}
    />
  );
}

export function AppHeader({
  children,
  homeHref = '/',
  className,
}: { children?: ReactNode; homeHref?: string; className?: string }) {
  const { t } = useLanguage();

  return (
    <header className="no-print border-b bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3"
      >
        {t('common.skip')}
      </a>
      <div
        className={cn(
          'mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6',
          className,
        )}
      >
        <Link href={homeHref} className="flex min-h-11 items-center">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          {children}
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
