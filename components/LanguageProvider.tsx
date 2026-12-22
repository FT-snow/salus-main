'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useSearchParams } from 'next/navigation';
import { createTranslator } from '@/lib/copy';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  isSupportedLanguage,
  type AppLanguage,
} from '@/lib/i18n';

type Translator = (
  key: string,
  vars?: Record<string, string | number>,
) => string;

type LanguageContextValue = {
  lang: AppLanguage;
  setLanguage: (next: AppLanguage) => void;
  t: Translator;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = 'salus:lang';

function detectPreferredLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return DEFAULT_LANGUAGE;
  const candidates = [
    ...(navigator.languages ?? []),
    navigator.language,
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (!candidate) continue;
    const short = candidate.toLowerCase().split('-')[0];
    if (isSupportedLanguage(short)) {
      return short;
    }
  }

  return DEFAULT_LANGUAGE;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<AppLanguage>(DEFAULT_LANGUAGE);
  const searchParams = useSearchParams();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('lang');
    if (isSupportedLanguage(fromUrl)) {
      setLang(fromUrl);
      return;
    }

    const fromStorage = localStorage.getItem(STORAGE_KEY);
    if (isSupportedLanguage(fromStorage)) {
      setLang(fromStorage);
      return;
    }

    setLang(detectPreferredLanguage());
  }, []);

  useEffect(() => {
    const fromUrl = searchParams.get('lang');
    if (!isSupportedLanguage(fromUrl)) return;
    if (fromUrl === lang) return;
    setLang(fromUrl);
  }, [searchParams, lang]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const setLanguage = useCallback((next: AppLanguage) => {
    setLang(next);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    window.history.replaceState({}, '', url.toString());
  }, []);

  const t = useMemo(() => createTranslator(lang), [lang]);

  const value = useMemo(
    () => ({ lang, setLanguage, t }),
    [lang, setLanguage, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }

  return {
    ...context,
    labels: LANGUAGE_LABELS,
    options: SUPPORTED_LANGUAGES,
  };
}
