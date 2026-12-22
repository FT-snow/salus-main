'use client';

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useSearchParams } from 'next/navigation';
import { createTranslator, loadCopy, type Translator } from '@/lib/copy';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  isSupportedLanguage,
  type AppLanguage,
} from '@/lib/i18n';

type LanguageContextValue = {
  lang: AppLanguage;
  setLanguage: (next: AppLanguage) => void;
  t: Translator;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = 'salus:lang';

function readStoredLanguage(): AppLanguage | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isSupportedLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

function detectPreferredLanguage(): AppLanguage {
  for (const candidate of navigator.languages ?? [navigator.language]) {
    const short = candidate?.toLowerCase().split('-')[0];
    if (isSupportedLanguage(short)) return short;
  }
  return DEFAULT_LANGUAGE;
}

// useSearchParams opts its subtree out of static HTML, so it lives in a leaf
// that renders nothing instead of around the whole app.
function LanguageFromUrl({
  onLanguage,
}: { onLanguage: (next: AppLanguage) => void }) {
  const fromUrl = useSearchParams().get('lang');
  useEffect(() => {
    if (isSupportedLanguage(fromUrl)) onLanguage(fromUrl);
  }, [fromUrl, onLanguage]);
  return null;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [{ lang, t }, setCopy] = useState(() => ({
    lang: DEFAULT_LANGUAGE,
    t: createTranslator(),
  }));
  const wantedRef = useRef<AppLanguage>(DEFAULT_LANGUAGE);

  const applyLanguage = useCallback(async (next: AppLanguage) => {
    if (wantedRef.current === next) return;
    const previous = wantedRef.current;
    wantedRef.current = next;
    try {
      const dict = await loadCopy(next);
      if (wantedRef.current !== next) return;
      setCopy({ lang: next, t: createTranslator(dict) });
      document.documentElement.lang = next;
    } catch {
      // The translation could not be downloaded: keep the current language.
      if (wantedRef.current === next) wantedRef.current = previous;
    }
  }, []);

  const rememberLanguage = useCallback(
    (next: AppLanguage) => {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {}
      void applyLanguage(next);
    },
    [applyLanguage],
  );

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (isSupportedLanguage(fromUrl)) return;
    void applyLanguage(readStoredLanguage() ?? detectPreferredLanguage());
  }, [applyLanguage]);

  const setLanguage = useCallback(
    (next: AppLanguage) => {
      rememberLanguage(next);
      const url = new URL(window.location.href);
      url.searchParams.set('lang', next);
      window.history.replaceState({}, '', url.toString());
    },
    [rememberLanguage],
  );

  const value = useMemo(
    () => ({ lang, setLanguage, t }),
    [lang, setLanguage, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      <Suspense fallback={null}>
        <LanguageFromUrl onLanguage={rememberLanguage} />
      </Suspense>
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
