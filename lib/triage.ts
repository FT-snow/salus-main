import type { Translator } from '@/lib/copy';
import { LANGUAGE_LABELS, isSupportedLanguage } from '@/lib/i18n';

export const CATEGORIES = [
  'general',
  'dermatology',
  'respiratory',
  'mental_health',
] as const;

export const URGENCIES = ['emergency', 'urgent', 'routine'] as const;

export type Category = (typeof CATEGORIES)[number];
export type Urgency = (typeof URGENCIES)[number];

export type Triage = {
  category: string;
  urgency: Urgency;
  language: string;
  symptoms: string;
};

export function categoryLabel(t: Translator, value: string): string {
  return (CATEGORIES as readonly string[]).includes(value)
    ? t(`category.${value as Category}`)
    : value;
}

export function languageLabel(value: string): string {
  return isSupportedLanguage(value) ? LANGUAGE_LABELS[value] : value;
}

export function generateSessionId(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => (b % 36).toString(36))
    .join('');
}
