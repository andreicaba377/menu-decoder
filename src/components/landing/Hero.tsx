"use client";

import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { ArrowRight, Camera, Sparkles, Star, TriangleAlert } from "lucide-react";
import { SplitText, EASE } from "@/components/motion";
import { useI18n } from "@/i18n/I18nProvider";

export default function Hero() {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const phoneY = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const phoneRotate = useTransform(scrollYProgress, [0, 1], [0, -6]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section ref={ref} className="relative overflow-hidden px-4 pb-24 pt-36 sm:pt-44">
      {/* ambient glow */}
      <div className="pointer-events-none absolute left-1/2 top-[-20%] h-[720px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(233,162,59,0.16),transparent_62%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(243,237,226,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(243,237,226,0.035)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />

      <div className="relative mx-auto grid max-w-[100rem] lg:px-6 items-center gap-16 lg:grid-cols-[1.15fr_0.85fr]">
        <motion.div style={{ y: textY, opacity: fade }}>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
            className="mb-7 inline-flex items-center gap-2 rounded-full border hairline bg-ink-2/70 px-3 py-1.5 text-xs text-muted"
          >
            <Sparkles className="size-3.5 text-saffron" />
            {t.hero.badge}
          </motion.div>

          <h1 className="font-serif text-[clamp(3rem,8vw,6.4rem)] leading-[0.92] tracking-[-0.02em] text-balance">
            <SplitText key={t.hero.title1} text={t.hero.title1} animateOnMount delay={0.1} />
            <br />
            <SplitText key={t.hero.title2} text={t.hero.title2} animateOnMount delay={0.25} />{" "}
            <em className="text-saffron">
              <SplitText key={t.hero.title3} text={t.hero.title3} animateOnMount delay={0.45} />
            </em>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.7, ease: EASE }}
            className="mt-7 max-w-xl text-lg leading-relaxed text-muted"
          >
            {t.hero.sub}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.85, ease: EASE }}
            className="mt-10 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/scan"
              className="group relative flex items-center gap-2.5 overflow-hidden rounded-full bg-saffron px-6 py-3.5 font-medium text-ink shadow-[0_10px_40px_-10px_rgba(233,162,59,0.7)] transition-transform hover:scale-[1.03]"
            >
              <Camera className="size-5" />
              {t.hero.ctaScan}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/scan?demo=1"
              className="rounded-full border hairline px-6 py-3.5 text-cream/90 transition-colors hover:bg-cream/5"
            >
              {t.hero.ctaDemo}
            </Link>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.1 }}
            className="mt-14 grid max-w-md grid-cols-3 gap-6 border-t hairline pt-6"
          >
            {t.hero.stats.map(([n, l]) => (
              <div key={l}>
                <dt className="font-serif text-3xl text-cream">{n}</dt>
                <dd className="mt-1 text-xs text-faint">{l}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        <motion.div style={{ y: phoneY, rotate: phoneRotate }} className="relative mx-auto w-full max-w-[340px]">
          <PhoneMock labels={t.hero} />
        </motion.div>
      </div>
    </section>
  );
}

function PhoneMock({ labels }: { labels: { mockTranslated: string; mockAllergens: string; mockLocal: string } }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 60, rotate: 4 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 1.4, delay: 0.3, ease: EASE }}
      className="relative"
    >
      <div className="relative aspect-[9/18.5] rounded-[2.8rem] border border-white/10 bg-gradient-to-b from-ink-3 to-ink-2 p-3 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.03)_inset]">
        <div className="absolute left-1/2 top-4 z-20 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
        <div className="relative h-full overflow-hidden rounded-[2.2rem] bg-[#2b2620]">
          {/* the "photographed" menu */}
          <div className="absolute inset-3 top-12 rotate-[-2deg] rounded-md bg-paper p-5 text-paper-ink shadow-xl">
            <p className="text-center font-serif text-2xl italic">Trattoria</p>
            <p className="mb-4 text-center text-[9px] tracking-[0.3em] text-paper-ink/60">FIRENZE · DAL 1872</p>
            {[
              ["Antipasti", [["Crostini di fegatini", "8"], ["Panzanella", "9"]]],
              ["Primi", [["Pappardelle al cinghiale", "14"], ["Ribollita", "11"]]],
              ["Secondi", [["Bistecca alla fiorentina", "55"], ["Lampredotto", "10"]]],
            ].map(([title, items]) => (
              <div key={title as string} className="mb-3">
                <p className="mb-1 border-b border-paper-ink/20 pb-0.5 font-serif text-sm italic">{title as string}</p>
                {(items as string[][]).map(([n, p]) => (
                  <div key={n} className="flex justify-between text-[10px] leading-5">
                    <span>{n}</span>
                    <span className="text-paper-ink/60">€{p}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          {/* scan frame + beam */}
          <div className="absolute inset-x-5 bottom-28 top-14">
            {["left-0 top-0 border-l-2 border-t-2 rounded-tl-xl", "right-0 top-0 border-r-2 border-t-2 rounded-tr-xl", "left-0 bottom-0 border-l-2 border-b-2 rounded-bl-xl", "right-0 bottom-0 border-r-2 border-b-2 rounded-br-xl"].map((c) => (
              <span key={c} className={`absolute size-7 border-saffron ${c}`} />
            ))}
            <div className="absolute inset-x-0 h-16 animate-scan bg-gradient-to-b from-transparent via-saffron/25 to-transparent">
              <div className="absolute inset-x-0 bottom-1/2 h-px bg-saffron shadow-[0_0_18px_2px_rgba(233,162,59,0.8)]" />
            </div>
          </div>
          {/* shutter */}
          <div className="absolute inset-x-0 bottom-6 flex justify-center">
            <div className="grid size-16 place-items-center rounded-full border-4 border-white/80">
              <div className="size-12 rounded-full bg-white" />
            </div>
          </div>
        </div>
      </div>

      {/* floating result chips */}
      <FloatChip className="-left-24 top-[22%] hidden sm:flex" delay={1.4}>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-faint">Pappardelle al cinghiale</p>
          <p className="text-sm text-cream">{labels.mockTranslated}</p>
        </div>
      </FloatChip>
      <FloatChip className="-right-4 top-[48%] sm:-right-10" delay={1.7} float="animate-[float_7s_ease-in-out_infinite]">
        <TriangleAlert className="size-4 text-tomato" />
        <span className="text-sm">{labels.mockAllergens}</span>
      </FloatChip>
      <FloatChip className="-left-16 bottom-[14%]" delay={2} float="animate-[float_8s_ease-in-out_infinite]">
        <Star className="size-4 fill-saffron text-saffron" />
        <span className="text-sm">{labels.mockLocal}</span>
      </FloatChip>
    </motion.div>
  );
}

function FloatChip({
  children,
  className,
  delay,
  float = "animate-float",
}: {
  children: React.ReactNode;
  className?: string;
  delay: number;
  float?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
      className={`absolute z-30 ${className}`}
    >
      <div className={`glass flex items-center gap-2.5 rounded-2xl border hairline px-4 py-3 shadow-2xl shadow-black/50 ${float}`}>
        {children}
      </div>
    </motion.div>
  );
}
