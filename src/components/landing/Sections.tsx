"use client";

import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { ArrowRight, Camera, ChefHat, Languages, Plus, ScanLine, ShieldCheck, Star, UtensilsCrossed } from "lucide-react";
import { Reveal, ScrollWords, SplitText, EASE } from "@/components/motion";
import { ALLERGEN_EMOJI } from "@/lib/allergens";
import { ALLERGEN_IDS } from "@/lib/schema";
import Logo from "@/components/Logo";
import { useI18n } from "@/i18n/I18nProvider";
import type { Dict } from "@/i18n/dictionaries/en";

/* ───────────────────────── Marquee ───────────────────────── */

const WORDS = ["Menù", "メニュー", "Carta", "Speisekarte", "Меню", "菜单", "Μενού", "قائمة الطعام", "Carte", "메뉴", "เมนู", "Cardápio", "Menükarte", "Thực đơn"];

export function Marquee() {
  return (
    <section className="relative border-y hairline py-7" aria-hidden>
      <div className="flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
        <div className="flex shrink-0 animate-marquee items-center gap-12 pr-12">
          {[...WORDS, ...WORDS].map((w, i) => (
            <span key={i} className="flex items-center gap-12 whitespace-nowrap font-serif text-4xl text-cream/35 italic">
              {w}
              <span className="size-1.5 rounded-full bg-saffron/60" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── How it works ───────────────────────── */

const STEP_ICONS = [Camera, ScanLine, UtensilsCrossed];

export function HowItWorks() {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.6"] });
  const line = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section id="how-it-works" className="px-4 py-32">
      <div className="mx-auto max-w-[100rem] lg:px-6">
        <SectionLabel>{t.how.label}</SectionLabel>
        <h2 className="mt-5 max-w-3xl font-serif text-[clamp(2.4rem,5.5vw,4.5rem)] leading-[0.98] tracking-tight text-balance">
          <SplitText key={t.how.title1} text={t.how.title1} />{" "}
          <em className="text-muted">
            <SplitText key={t.how.title2} text={t.how.title2} delay={0.2} />
          </em>
        </h2>

        <div ref={ref} className="relative mt-20 grid gap-6 md:grid-cols-3">
          <div className="absolute left-0 right-0 top-[38px] hidden h-px bg-cream/10 md:block" />
          <motion.div style={{ scaleX: line }} className="absolute left-0 right-0 top-[38px] hidden h-px origin-left bg-saffron md:block" />
          {t.how.steps.map((s, i) => {
            const Icon = STEP_ICONS[i];
            return (
              <Reveal key={i} delay={i * 0.12}>
                <div className="group relative h-full rounded-3xl border hairline bg-ink-2/60 p-7 transition-colors duration-500 hover:bg-ink-2">
                  <div className="relative z-10 mb-10 flex items-center justify-between">
                    <div className="grid size-[52px] place-items-center rounded-2xl border hairline bg-ink-3 transition-colors duration-500 group-hover:border-saffron/40 group-hover:bg-saffron/10">
                      <Icon className="size-6 text-saffron" />
                    </div>
                    <span className="font-mono text-xs text-faint">0{i + 1}</span>
                  </div>
                  <h3 className="font-serif text-3xl">{s.title}</h3>
                  <p className="mt-3 leading-relaxed text-muted">{s.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Sticky features ───────────────────────── */

const FEATURE_ICONS = [Languages, ChefHat, ShieldCheck, Star];

export function Features() {
  const { t } = useI18n();
  const items = t.features.items;
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(Math.min(items.length - 1, Math.floor(v * items.length)));
  });
  const Icon = FEATURE_ICONS[active];

  return (
    <section id="features" ref={ref} className="relative px-4" style={{ height: `${items.length * 90 + 30}vh` }}>
      <div className="sticky top-0 flex h-svh items-center">
        <div className="mx-auto grid w-full max-w-[100rem] lg:px-6 items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionLabel>{t.features.label}</SectionLabel>
            <div className="relative mt-6 min-h-[300px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -30, filter: "blur(8px)" }}
                  transition={{ duration: 0.55, ease: EASE }}
                >
                  <p className="mb-3 flex items-center gap-2 text-sm text-saffron">
                    <Icon className="size-4" />
                    {items[active].kicker}
                  </p>
                  <h3 className="font-serif text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[1] tracking-tight text-balance">
                    {items[active].title}
                  </h3>
                  <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">{items[active].text}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-8 flex gap-2">
              {items.map((f, i) => (
                <div key={i} className="h-1 w-14 overflow-hidden rounded-full bg-cream/10">
                  <motion.div
                    className="h-full bg-saffron"
                    animate={{ width: i <= active ? "100%" : "0%" }}
                    transition={{ duration: 0.5, ease: EASE }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="relative hidden aspect-square w-full max-w-[520px] justify-self-end lg:block">
            <div className="absolute inset-0 rounded-[2.5rem] bg-[radial-gradient(circle_at_30%_20%,rgba(233,162,59,0.18),transparent_60%)]" />
            <div className="absolute inset-0 rounded-[2.5rem] border hairline bg-ink-2/70" />
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, scale: 0.94, rotate: -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 1.04, rotate: 2 }}
                transition={{ duration: 0.6, ease: EASE }}
                className="absolute inset-10 flex items-center justify-center"
              >
                <FeatureVisual index={active} t={t} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureVisual({ index, t }: { index: number; t: Dict }) {
  const card = "w-full rounded-3xl border hairline bg-ink-3 p-6 shadow-2xl shadow-black/50";
  const f = t.features;
  if (index === 0)
    return (
      <div className="w-full space-y-4">
        <div className={`${card} rotate-[-3deg] bg-paper text-paper-ink`}>
          <p className="font-serif text-3xl italic">{f.v0.original}</p>
          <p className="mt-1 text-sm text-paper-ink/60">{f.v0.originalSub}</p>
        </div>
        <div className="flex justify-center">
          <ArrowRight className="size-6 rotate-90 text-saffron" />
        </div>
        <div className={`${card} rotate-[2deg]`}>
          <p className="font-serif text-3xl">{f.v0.translated}</p>
          <p className="mt-1 font-mono text-xs text-saffron">lam-pre-DOT-to</p>
          <p className="mt-3 text-sm text-muted">{f.v0.desc}</p>
        </div>
      </div>
    );
  if (index === 1)
    return (
      <div className={card}>
        <p className="font-serif text-3xl">{f.v1.name}</p>
        <p className="mt-1 text-sm text-muted">{f.v1.sub}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {f.v1.ingredients.map((x, i) => (
            <motion.span
              key={x}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.07, ease: EASE, duration: 0.5 }}
              className="rounded-full border hairline bg-ink-2 px-3 py-1.5 text-sm"
            >
              {x}
            </motion.span>
          ))}
        </div>
        <div className="mt-6 flex gap-2 text-xs">
          <span className="rounded-full bg-basil/15 px-2.5 py-1 text-basil">{f.v1.vegan}</span>
          <span className="rounded-full bg-cream/5 px-2.5 py-1 text-muted">{f.v1.notSpicy}</span>
        </div>
      </div>
    );
  if (index === 2)
    return (
      <div className={card}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-serif text-3xl">{f.v2.name}</p>
            <p className="text-sm text-muted">{f.v2.sub}</p>
          </div>
          <span className="rounded-full bg-tomato/15 px-3 py-1 text-right text-xs font-medium text-tomato">{f.v2.badge}</span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2">
          {(["gluten", "eggs", "nuts", "sulphites"] as const).map((a, i) => (
            <motion.div
              key={a}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 + i * 0.08, duration: 0.5, ease: EASE }}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${
                a === "nuts" ? "border-tomato/50 bg-tomato/10 text-cream" : "hairline bg-ink-2 text-muted"
              }`}
            >
              <span>{ALLERGEN_EMOJI[a]}</span>
              {t.allergenNames[a]}
            </motion.div>
          ))}
        </div>
      </div>
    );
  return (
    <div className="w-full space-y-3">
      {f.v3.map(([n, r], i) => (
        <motion.div
          key={n}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 + i * 0.12, duration: 0.6, ease: EASE }}
          className="flex gap-4 rounded-2xl border hairline bg-ink-3 p-4"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-saffron/15 font-serif text-xl text-saffron">{i + 1}</span>
          <div>
            <p className="font-serif text-xl">{n}</p>
            <p className="text-sm text-muted">{r}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ───────────────────────── Statement ───────────────────────── */

export function Statement() {
  const { t } = useI18n();
  return (
    <section className="px-4 py-40">
      <div className="mx-auto max-w-5xl">
        <ScrollWords
          key={t.statement}
          className="font-serif text-[clamp(2rem,4.8vw,4rem)] leading-[1.08] tracking-tight"
          text={t.statement}
        />
      </div>
    </section>
  );
}

/* ───────────────────────── Allergens ───────────────────────── */

export function Allergens() {
  const { t } = useI18n();
  return (
    <section id="allergens" className="px-4 py-28">
      <div className="mx-auto grid max-w-[100rem] lg:px-6 gap-16 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <SectionLabel>{t.allergens.label}</SectionLabel>
          <h2 className="mt-5 font-serif text-[clamp(2.4rem,5vw,4.2rem)] leading-[0.98] tracking-tight text-balance">
            <SplitText key={t.allergens.title1} text={t.allergens.title1} />{" "}
            <em className="text-saffron">
              <SplitText key={t.allergens.title2} text={t.allergens.title2} delay={0.2} />
            </em>
          </h2>
          <Reveal delay={0.2}>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">{t.allergens.text}</p>
            <p className="mt-4 max-w-md text-sm text-faint">{t.allergens.disclaimer}</p>
          </Reveal>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ALLERGEN_IDS.map((id, i) => (
            <motion.div
              key={id}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.7, delay: (i % 6) * 0.06, ease: EASE }}
              whileHover={{ y: -4 }}
              className="group flex items-center gap-3 rounded-2xl border hairline bg-ink-2/70 px-4 py-4 transition-colors hover:border-saffron/40 hover:bg-ink-2"
            >
              <span className="text-2xl transition-transform duration-500 group-hover:scale-125">{ALLERGEN_EMOJI[id]}</span>
              <span className="text-sm">{t.allergenNames[id]}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── FAQ ───────────────────────── */

export function Faq() {
  const { t } = useI18n();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="px-4 py-28">
      <div className="mx-auto max-w-3xl">
        <SectionLabel>{t.faq.label}</SectionLabel>
        <h2 className="mt-5 font-serif text-[clamp(2.4rem,5vw,4rem)] leading-none tracking-tight">
          <SplitText key={t.faq.title} text={t.faq.title} />
        </h2>
        <div className="mt-12 divide-y divide-cream/10 border-y hairline">
          {t.faq.items.map(([q, a], i) => (
            <div key={i}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between gap-6 py-6 text-left"
                aria-expanded={open === i}
              >
                <span className="font-serif text-2xl">{q}</span>
                <motion.span animate={{ rotate: open === i ? 45 : 0 }} transition={{ duration: 0.4, ease: EASE }}>
                  <Plus className="size-5 text-saffron" />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="overflow-hidden"
                  >
                    <p className="max-w-2xl pb-6 leading-relaxed text-muted">{a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── CTA + Footer ───────────────────────── */

export function FinalCta() {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.88, 1]);
  const radius = useTransform(scrollYProgress, [0, 1], [64, 32]);

  return (
    <section ref={ref} className="px-4 pb-10 pt-20">
      <motion.div
        style={{ scale, borderRadius: radius }}
        className="relative mx-auto max-w-[100rem] overflow-hidden bg-saffron px-6 py-24 text-center text-ink sm:py-32"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(255,255,255,0.45),transparent_60%)]" />
        <h2 className="relative mx-auto max-w-3xl font-serif text-[clamp(2.6rem,6.5vw,5.6rem)] leading-[0.95] tracking-tight text-balance">
          {t.cta.title1} <em>{t.cta.title2}</em>
        </h2>
        <Link
          href="/scan"
          className="group relative mt-10 inline-flex items-center gap-2.5 rounded-full bg-ink px-7 py-4 font-medium text-cream transition-transform hover:scale-[1.04]"
        >
          <Camera className="size-5 text-saffron" />
          {t.cta.button}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </motion.div>
      <footer className="mx-auto mt-16 flex max-w-[100rem] flex-col items-center justify-between gap-6 border-t hairline py-8 text-sm text-faint sm:flex-row">
        <Logo />
        <p className="text-center">{t.cta.footer}</p>
      </footer>
    </section>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Reveal y={10}>
      <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-saffron">
        <span className="h-px w-8 bg-saffron" />
        {children}
      </p>
    </Reveal>
  );
}
