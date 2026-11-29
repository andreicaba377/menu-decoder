"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./locales";
import type { Dict } from "./dictionaries/en";
import en from "./dictionaries/en";
import ro from "./dictionaries/ro";
import es from "./dictionaries/es";
import fr from "./dictionaries/fr";
import de from "./dictionaries/de";
import it from "./dictionaries/it";
import { platform } from "@/lib/platform";

const DICTS: Record<Locale, Dict> = { en, ro, es, fr, de, it };
const STORAGE_KEY = "md.locale";

type Ctx = { locale: Locale; setLocale: (l: Locale) => void; t: Dict };

const I18nContext = createContext<Ctx>({ locale: DEFAULT_LOCALE, setLocale: () => {}, t: en });

/**
 * @param fallbackLocale language to use when the user never picked one here
 *   (the Anna build passes the dashboard's language); the web build stays on English.
 */
export function I18nProvider({ children, fallbackLocale = DEFAULT_LOCALE }: { children: ReactNode; fallbackLocale?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(fallbackLocale);

  useEffect(() => {
    const saved = platform.kv.get(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isLocale(saved)) setLocaleState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    platform.kv.set(STORAGE_KEY, l);
  }, []);

  return <I18nContext.Provider value={{ locale, setLocale, t: DICTS[locale] }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
