import type { AppLanguage } from '@/lib/i18n';
import { type CopyKey, en } from './en';

type Dict = Record<CopyKey, string>;
type Vars = Record<string, string | number>;

export type Translator = (key: CopyKey, vars?: Vars) => string;
export type { CopyKey };

export async function loadCopy(lang: AppLanguage): Promise<Dict> {
  switch (lang) {
    case 'hi':
      return (await import('./hi')).hi;
    case 'es':
      return (await import('./es')).es;
    case 'fr':
      return (await import('./fr')).fr;
    default:
      return en;
  }
}

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    const value = vars[key];
    return value == null ? `{${key}}` : String(value);
  });
}

export function createTranslator(dict: Dict = en): Translator {
  return (key, vars) => interpolate(dict[key] ?? en[key] ?? key, vars);
}
