"use client";

import Link from "next/link";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { ArrowUpRight, Camera } from "lucide-react";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useI18n } from "@/i18n/I18nProvider";

export default function Nav() {
  const { t } = useI18n();
  const { scrollY, scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  const links = [
    { href: "#how-it-works", label: t.nav.how },
    { href: "#features", label: t.nav.features },
    { href: "#allergens", label: t.nav.allergens },
    { href: "#faq", label: t.nav.faq },
  ];

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    setHidden(y > 400 && y > prev + 4);
    if (y < prev - 4) setHidden(false);
  });

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: hidden ? -90 : 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 top-0 z-50 px-4 pt-[max(1rem,env(safe-area-inset-top))]"
    >
      <nav
        className={`mx-auto flex max-w-[100rem] items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-all duration-500 sm:px-5 ${
          scrolled ? "glass hairline shadow-2xl shadow-black/40" : "border-transparent"
        }`}
      >
        <Logo />
        <ul className="hidden items-center gap-8 text-sm text-muted lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="transition-colors hover:text-cream">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link
            href="/scan"
            className="group hidden items-center gap-1.5 rounded-full bg-cream px-4 py-2 text-sm font-medium text-ink transition-transform hover:scale-[1.03] sm:flex"
          >
            {t.nav.scan}
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
          <Link
            href="/scan"
            aria-label={t.nav.scan}
            className="grid size-9 place-items-center rounded-full bg-cream text-ink sm:hidden"
          >
            <Camera className="size-4" />
          </Link>
        </div>
      </nav>
      <motion.div style={{ scaleX: scrollYProgress }} className="fixed inset-x-0 top-0 h-[2px] origin-left bg-saffron" />
    </motion.header>
  );
}
