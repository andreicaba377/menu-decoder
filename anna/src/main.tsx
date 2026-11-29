import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import SmoothScroll from "@/components/SmoothScroll";
import ScanApp from "@/components/scan/ScanApp";
import { I18nProvider } from "@/i18n/I18nProvider";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/locales";
import { connectAnna, installAnnaPlatform, localeFromAnna } from "./annaPlatform";

/** Inside Anna the app opens straight on the scanner (the store listing replaces the landing page). */
async function start() {
  const anna = await connectAnna();
  if (anna) await installAnnaPlatform(anna);

  const lang = localeFromAnna(anna);
  const fallbackLocale = isLocale(lang) ? lang : DEFAULT_LOCALE;

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <SmoothScroll />
      <I18nProvider fallbackLocale={fallbackLocale}>
        <ScanApp />
      </I18nProvider>
    </StrictMode>,
  );

  // Dev-only end-to-end check (VITE_SELFTEST=1); removed from normal builds
  if (import.meta.env.VITE_SELFTEST === "1" && anna) {
    const { runSelfTest } = await import("./selftest");
    runSelfTest();
  }
}

start();
