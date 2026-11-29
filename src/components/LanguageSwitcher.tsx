"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { LOCALES } from "@/i18n/locales";
import { EASE } from "@/components/motion";

export default function LanguageSwitcher({ align = "right" }: { align?: "left" | "right" }) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.common.language}
        className="flex items-center gap-1.5 rounded-full border hairline px-3 py-2 text-sm text-muted transition-colors hover:bg-cream/5 hover:text-cream"
      >
        <Globe className="size-4" />
        <span className="font-mono text-xs uppercase">{locale}</span>
        <ChevronDown className={`size-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.25, ease: EASE }}
            className={`absolute top-[calc(100%+8px)] bg-ink-2/95 backdrop-blur-xl z-[80] w-48 origin-top overflow-hidden rounded-2xl border hairline p-1.5 shadow-2xl shadow-black/60 ${
              align === "right" ? "right-0" : "left-0"
            }`}
          >
            <li className="px-3 pb-1.5 pt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">{t.common.language}</li>
            {LOCALES.map((l, i) => (
              <motion.li
                key={l.code}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03, duration: 0.3, ease: EASE }}
              >
                <button
                  role="option"
                  aria-label={l.label}
                  aria-selected={locale === l.code}
                  onClick={() => {
                    setLocale(l.code);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                    locale === l.code ? "bg-cream/10 text-cream" : "text-muted hover:bg-cream/5 hover:text-cream"
                  }`}
                >
                  <span className="w-6 font-mono text-[11px] uppercase text-faint">{l.code}</span>
                  <span className="flex-1">{l.label}</span>
                  {locale === l.code && <Check className="size-4 text-saffron" />}
                </button>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
