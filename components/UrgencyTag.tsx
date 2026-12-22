'use client';

import { useLanguage } from '@/components/LanguageProvider';
import type { Urgency } from '@/lib/triage';
import { cn } from '@/lib/utils';

const TONES: Record<Urgency, string> = {
  emergency: 'bg-emergency text-white',
  urgent: 'bg-urgent-soft text-urgent',
  routine: 'bg-secondary text-secondary-foreground',
};

export function UrgencyTag({ urgency }: { urgency: Urgency }) {
  const { t } = useLanguage();
  return (
    <span
      className={cn(
        'inline-block whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold',
        TONES[urgency],
      )}
    >
      {t(`urgency.${urgency}`)}
    </span>
  );
}
