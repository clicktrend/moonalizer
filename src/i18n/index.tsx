import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LocaleId, LocaleMeta, TranslationDict } from './types';
import { de } from './locales/de';
import { en } from './locales/en';
import { ar } from './locales/ar';
import { tr } from './locales/tr';
import { id } from './locales/id';
import { ms } from './locales/ms';
import { ur } from './locales/ur';
import { fa } from './locales/fa';
import { fr } from './locales/fr';
import { bn } from './locales/bn';
import { bs } from './locales/bs';
import { es } from './locales/es';

export const DICTIONARIES: Record<LocaleId, TranslationDict> = {
  de,
  en,
  ar,
  tr,
  id,
  ms,
  ur,
  fa,
  fr,
  bn,
  bs,
  es,
};

export const LOCALE_LIST: readonly LocaleMeta[] = [
  de.meta,
  en.meta,
  ar.meta,
  tr.meta,
  id.meta,
  ms.meta,
  ur.meta,
  fa.meta,
  fr.meta,
  bn.meta,
  bs.meta,
  es.meta,
];

const STORAGE_KEY = 'moonalizer_locale';

export function isSupportedLocale(value: string | null | undefined): value is LocaleId {
  return Boolean(value && value in DICTIONARIES);
}

export function detectInitialLocale(): LocaleId {
  if (typeof window !== 'undefined') {
    // 1. Explicit URL parameter ?lang=ar
    const urlLang = new URLSearchParams(window.location.search).get('lang')?.toLowerCase().slice(0, 2);
    if (isSupportedLocale(urlLang)) return urlLang;

    // 2. Persisted user preference
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)?.toLowerCase().slice(0, 2);
      if (isSupportedLocale(saved)) return saved;
    } catch {
      // Ignore private-mode storage errors
    }

    // 3. Browser language list
    const browserLangs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const raw of browserLangs) {
      const code = raw?.toLowerCase().slice(0, 2);
      if (isSupportedLocale(code)) return code;
    }
  }
  return 'de';
}

interface I18nContextValue {
  locale: LocaleId;
  dir: 'ltr' | 'rtl';
  t: TranslationDict;
  setLocale: (next: LocaleId) => void;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'de',
  dir: 'ltr',
  t: de,
  setLocale: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleId>(() => detectInitialLocale());

  const setLocale = useCallback((next: LocaleId) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const dict = DICTIONARIES[locale];
  const dir = dict.meta.dir;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const value = useMemo<I18nContextValue>(
    () => ({ locale, dir, t: dict, setLocale }),
    [locale, dir, dict, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export * from './types';
export * from './domain';
