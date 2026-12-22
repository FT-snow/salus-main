'use client';

import { useLanguage } from '@/components/LanguageProvider';
import type { AppLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, setLanguage, options, labels, t } = useLanguage();

  return (
    <select
      aria-label={t('common.language')}
      value={lang}
      onChange={(e) => setLanguage(e.target.value as AppLanguage)}
      className={cn(
        'h-11 max-w-full cursor-pointer rounded-md border border-input bg-background px-2 text-base text-foreground hover:bg-secondary',
        className,
      )}
    >
      {options.map((code) => (
        <option key={code} value={code} lang={code}>
          {labels[code]}
        </option>
      ))}
    </select>
  );
}
