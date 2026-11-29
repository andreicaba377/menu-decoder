"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { EASE } from "@/components/motion";
import { useI18n } from "@/i18n/I18nProvider";

const STEP_COUNT = 6;

export default function Analyzing({ image, onCancel }: { image: string; onCancel: () => void }) {
  const { t } = useI18n();
  const STEPS = t.analyzing.steps;
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(4);

  useEffect(() => {
    const s = setInterval(() => setStep((x) => Math.min(STEP_COUNT - 1, x + 1)), 5500);
    // Asymptotic fake progress: approaches 95% but never claims done
    const p = setInterval(() => setProgress((x) => x + (95 - x) * 0.045), 200);
    return () => {
      clearInterval(s);
      clearInterval(p);
    };
  }, []);

  return (
    <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:gap-20 py-14 md:grid-cols-2 md:py-24">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, rotate: -2 }}
        animate={{ opacity: 1, scale: 1, rotate: -1.5 }}
        transition={{ duration: 0.9, ease: EASE }}
        className="relative mx-auto w-full max-w-sm"
      >
        <div className="relative overflow-hidden rounded-3xl border hairline shadow-2xl shadow-black/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={t.analyzing.photoAlt} className="max-h-[60vh] w-full object-cover" />
          <div className="absolute inset-0 bg-ink/30" />
          <div className="absolute inset-x-0 h-24 animate-scan bg-gradient-to-b from-transparent via-saffron/30 to-transparent">
            <div className="absolute inset-x-0 bottom-1/2 h-0.5 bg-saffron shadow-[0_0_24px_4px_rgba(233,162,59,0.8)]" />
          </div>
          {["left-3 top-3 border-l-2 border-t-2 rounded-tl-xl", "right-3 top-3 border-r-2 border-t-2 rounded-tr-xl", "left-3 bottom-3 border-l-2 border-b-2 rounded-bl-xl", "right-3 bottom-3 border-r-2 border-b-2 rounded-br-xl"].map((c) => (
            <span key={c} className={`absolute size-8 border-saffron ${c}`} />
          ))}
        </div>
      </motion.div>

      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-saffron">{t.analyzing.label}</p>
        <h2 className="mt-3 font-serif text-5xl leading-none">
          <span className="shimmer-text">{t.analyzing.title}</span>
        </h2>

        <div className="mt-8 h-1 overflow-hidden rounded-full bg-cream/10">
          <motion.div className="h-full bg-saffron" animate={{ width: `${progress}%` }} transition={{ ease: "linear", duration: 0.2 }} />
        </div>

        <ul className="mt-8 space-y-3.5">
          {STEPS.map((s, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: i <= step ? 1 : 0.3, x: 0 }}
              transition={{ delay: i * 0.06, duration: 0.5, ease: EASE }}
              className="flex items-center gap-3"
            >
              <span className="grid size-6 place-items-center">
                <AnimatePresence mode="wait">
                  {i < step ? (
                    <motion.span key="done" initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid size-6 place-items-center rounded-full bg-saffron/15">
                      <Check className="size-3.5 text-saffron" />
                    </motion.span>
                  ) : i === step ? (
                    <motion.span key="spin" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <Loader2 className="size-4 animate-spin text-saffron" />
                    </motion.span>
                  ) : (
                    <span className="size-1.5 rounded-full bg-cream/30" />
                  )}
                </AnimatePresence>
              </span>
              <span className={i === step ? "text-cream" : "text-muted"}>{s}</span>
            </motion.li>
          ))}
        </ul>

        <button onClick={onCancel} className="mt-10 text-sm text-faint underline-offset-4 hover:text-cream hover:underline">
          {t.analyzing.cancel}
        </button>
      </div>
    </div>
  );
}
