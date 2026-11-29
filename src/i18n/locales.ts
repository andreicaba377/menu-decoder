export const LOCALES = [
  { code: "en", label: "English", target: "English", dateLocale: "en-GB" },
  { code: "ro", label: "Română", target: "Romanian", dateLocale: "ro-RO" },
  { code: "es", label: "Español", target: "Spanish", dateLocale: "es-ES" },
  { code: "fr", label: "Français", target: "French", dateLocale: "fr-FR" },
  { code: "de", label: "Deutsch", target: "German", dateLocale: "de-DE" },
  { code: "it", label: "Italiano", target: "Italian", dateLocale: "it-IT" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];

export const DEFAULT_LOCALE: Locale = "en";

export const isLocale = (v: unknown): v is Locale => LOCALES.some((l) => l.code === v);

export const localeInfo = (code: Locale) => LOCALES.find((l) => l.code === code)!;
