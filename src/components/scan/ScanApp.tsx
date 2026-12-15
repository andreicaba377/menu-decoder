"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Camera, Clock, FileText, Focus, House, Sun, ImageUp, Sparkles, Trash2, TriangleAlert, Zap } from "lucide-react";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { EASE } from "@/components/motion";
import { compressImage } from "@/lib/image";
import { history, prefs, type HistoryEntry } from "@/lib/storage";
import type { AllergenId, MenuResult } from "@/lib/schema";
import { getDemo } from "@/lib/demo";
import type { ErrorCode } from "@/lib/errors";
import { DecodeFailure, platform } from "@/lib/platform";
import { scrollToTop } from "@/lib/lenis";
import { useI18n } from "@/i18n/I18nProvider";
import { LOCALES, localeInfo } from "@/i18n/locales";
import Analyzing from "./Analyzing";
import AllergyPicker from "./AllergyPicker";
import Dictionary from "./Dictionary";
import { MAX_CUSTOM_ALLERGIES, normalize } from "@/lib/customAllergies";
import Results from "./Results";

const TIP_ICONS = [Sun, FileText, Focus];

type State =
  | { phase: "idle" }
  | { phase: "loading"; image: string }
  | { phase: "result"; result: MenuResult }
  | { phase: "demo" }
  | { phase: "error"; code: ErrorCode };

export default function ScanApp() {
  const { t, locale } = useI18n();
  const [state, setState] = useState<State>({ phase: "idle" });
  const [allergies, setAllergies] = useState<AllergenId[]>([]);
  const [customAllergies, setCustomAllergies] = useState<string[]>([]);
  const [targetOverride, setTargetOverride] = useState<string | null>(null);
  const [recent, setRecent] = useState<HistoryEntry[]>([]);
  const [dragging, setDragging] = useState(false);
  /** Photo scan (AI) or the free offline dictionary */
  const [mode, setMode] = useState<"photo" | "dictionary">("photo");
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Translation target follows the interface language unless the user picked one explicitly
  const target = targetOverride ?? localeInfo(locale).target;

  useEffect(() => {
    // Hydrate saved preferences after mount (localStorage is client-only)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAllergies(prefs.getAllergies());
    setCustomAllergies(prefs.getCustomAllergies());
    setTargetOverride(prefs.getTarget());
    setRecent(history.list());
    if (new URLSearchParams(window.location.search).get("demo") === "1") setState({ phase: "demo" });
  }, []);

  useEffect(() => {
    scrollToTop();
  }, [state.phase]);

  // Expose the header height so sticky bars below it sit flush (it changes with safe-area insets)
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Phone/browser Back from a result returns to the scanner instead of leaving the page
  // (not inside Anna's iframe: its history belongs to the dashboard)
  const inFlow = state.phase !== "idle";
  useEffect(() => {
    if (!inFlow || platform.embedded) return;
    // Keep Next.js router internals in the entry so its own popstate handling stays happy
    window.history.pushState({ ...(window.history.state ?? {}), mdScan: true }, "");
    const onPop = () => {
      abortRef.current?.abort();
      setState({ phase: "idle" });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [inFlow]);

  const toggleAllergy = (id: AllergenId) => {
    const next = allergies.includes(id) ? allergies.filter((a) => a !== id) : [...allergies, id];
    setAllergies(next);
    prefs.setAllergies(next);
  };

  const addCustomAllergy = (name: string) => {
    if (customAllergies.length >= MAX_CUSTOM_ALLERGIES || customAllergies.some((c) => normalize(c) === normalize(name))) return;
    const next = [...customAllergies, name];
    setCustomAllergies(next);
    prefs.setCustomAllergies(next);
  };

  const removeCustomAllergy = (name: string) => {
    const next = customAllergies.filter((c) => c !== name);
    setCustomAllergies(next);
    prefs.setCustomAllergies(next);
  };

  const chooseTarget = (l: string) => {
    setTargetOverride(l);
    prefs.setTarget(l);
  };

  /** Sends a prepared image (data: URL) to the platform's decoder (web: /api/decode, Anna: anna.llm). */
  const analyzeImage = useCallback(
    async (image: string) => {
      setState({ phase: "loading", image });
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const result = await platform.decode({ image, language: target, allergies, customAllergies, signal: controller.signal });
        if (controller.signal.aborted) return;
        history.add(result);
        setRecent(history.list());
        setState({ phase: "result", result });
      } catch (e) {
        if (controller.signal.aborted || (e as Error).name === "AbortError") return;
        setState({ phase: "error", code: e instanceof DecodeFailure ? e.code : "unknown" });
      }
    },
    [target, allergies, customAllergies],
  );

  /** A menu decoded offline by the dictionary: saved and shown like a scan, at no cost. */
  const showDecoded = (result: MenuResult) => {
    history.add(result);
    setRecent(history.list());
    setState({ phase: "result", result });
  };

  const analyze = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/") && !/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name)) {
        setState({ phase: "error", code: "not_image" });
        return;
      }
      let image: string;
      try {
        image = await compressImage(file);
      } catch {
        setState({ phase: "error", code: "read_failed" });
        return;
      }
      await analyzeImage(image);
    },
    [analyzeImage],
  );

  /** Native camera when the platform has one (Anna mobile), else the browser's camera picker. */
  const takePhoto = async () => {
    if (platform.captureCamera) {
      try {
        const image = await platform.captureCamera();
        if (image) await analyzeImage(image);
        return;
      } catch {
        /* unsupported here (e.g. Anna desktop) — fall back to the file input */
      }
    }
    cameraRef.current?.click();
  };

  const onFiles = (files: FileList | null) => {
    const f = files?.[0];
    if (f) analyze(f);
  };

  const reset = () => {
    abortRef.current?.abort();
    if (cameraRef.current) cameraRef.current.value = "";
    if (galleryRef.current) galleryRef.current.value = "";
    // Drop the history entry pushed when the flow started; popstate then resets the state
    if (window.history.state?.mdScan) window.history.back();
    else setState({ phase: "idle" });
  };

  const dateLocale = localeInfo(locale).dateLocale;

  return (
    <div className="min-h-screen">
      <header ref={headerRef} className="glass sticky top-0 z-40 border-b hairline pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-[100rem] items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-10">
          {platform.embedded ? (
            // Inside Anna there is no landing page: the logo takes you back to the scanner start
            <button onClick={reset} aria-label={t.common.home} className="rounded-lg text-left">
              <Logo />
            </button>
          ) : (
            <Logo />
          )}
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            {state.phase === "idle" ? (
              !platform.embedded && (
                <Link href="/" className="hidden items-center gap-1.5 px-2 text-sm text-muted transition-colors hover:text-cream sm:flex">
                  <ArrowLeft className="size-4" /> {t.common.home}
                </Link>
              )
            ) : (
              <>
                {/* Back to the scanner start (allergies, language, recent scans) */}
                <button
                  onClick={reset}
                  aria-label={t.common.home}
                  title={t.common.home}
                  className="flex items-center gap-2 rounded-full border hairline px-3 py-2 text-sm transition-colors hover:bg-cream/5 sm:px-4"
                >
                  <House className="size-4 text-saffron" /> <span className="hidden min-[440px]:inline">{t.common.home}</span>
                </button>
                {/* Straight to the camera / photo picker for the next menu */}
                <button
                  onClick={takePhoto}
                  aria-label={t.common.scanAnother}
                  title={t.common.scanAnother}
                  className="flex items-center gap-2 rounded-full bg-saffron px-3 py-2 text-sm font-medium text-ink transition-transform hover:scale-[1.03] sm:px-4"
                >
                  <Camera className="size-4" /> <span className="hidden md:inline">{t.common.scanAnother}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFiles(e.target.files)} />
      <input ref={galleryRef} type="file" accept="image/*" hidden onChange={(e) => onFiles(e.target.files)} />

      <AnimatePresence mode="wait">
        {state.phase === "idle" && (
          <motion.main
            key="idle"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mx-auto max-w-[100rem] px-4 sm:px-6 lg:px-10 pb-24 pt-12"
          >
            <div className="grid gap-10 lg:grid-cols-[minmax(0,1.45fr)_minmax(380px,1fr)] lg:gap-12 xl:gap-16">
              <div className="flex flex-col">
                <h1 className="font-serif text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.95] tracking-tight">
                  {t.scan.title1} <em className="text-saffron">{t.scan.title2}</em>
                </h1>
                <p className="mt-4 max-w-lg text-muted">{t.scan.sub}</p>

                {/* Photo scan (AI, costs Energy) or the free offline dictionary */}
                <div role="tablist" className="mt-8 grid grid-cols-2 gap-2 rounded-[1.4rem] border hairline bg-ink-2/60 p-1.5 sm:max-w-md">
                  {(
                    [
                      { id: "photo", icon: Camera, label: t.scan.modePhoto, hint: t.scan.modePhotoHint },
                      { id: "dictionary", icon: BookOpen, label: t.scan.modeDictionary, hint: t.scan.modeDictionaryHint },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      role="tab"
                      aria-selected={mode === m.id}
                      onClick={() => setMode(m.id)}
                      className="relative rounded-2xl px-4 py-2.5 text-left transition-colors"
                    >
                      {mode === m.id && (
                        <motion.span layoutId="scan-mode" className="absolute inset-0 rounded-2xl bg-cream" transition={{ type: "spring", bounce: 0.2, duration: 0.5 }} />
                      )}
                      <span className={`relative flex items-center gap-2 ${mode === m.id ? "text-ink" : "text-muted hover:text-cream"}`}>
                        <m.icon className="size-4 shrink-0" />
                        <span>
                          <span className="block text-sm font-medium leading-tight">{m.label}</span>
                          <span className={`block text-[11px] leading-tight ${mode === m.id ? "text-ink/70" : "text-faint"}`}>{m.hint}</span>
                        </span>
                      </span>
                    </button>
                  ))}
                </div>

                {mode === "dictionary" ? (
                  <div className="mt-6">
                    <Dictionary allergies={allergies} customAllergies={customAllergies} onDecoded={showDecoded} />
                  </div>
                ) : (
                <>
                <motion.div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    onFiles(e.dataTransfer.files);
                  }}
                  animate={{ scale: dragging ? 1.015 : 1 }}
                  className={`relative mt-6 flex flex-1 items-center justify-center overflow-hidden rounded-[2rem] border-2 border-dashed p-8 transition-colors sm:p-12 lg:min-h-[440px] ${
                    dragging ? "border-saffron bg-saffron/5" : "border-cream/15 bg-ink-2/60"
                  }`}
                >
                  <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-saffron/10 blur-3xl" />
                  <div className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-saffron/[0.06] blur-3xl" />
                  {/* scan-frame corners */}
                  {[
                    "left-6 top-6 border-l-2 border-t-2 rounded-tl-2xl",
                    "right-6 top-6 border-r-2 border-t-2 rounded-tr-2xl",
                    "left-6 bottom-6 border-l-2 border-b-2 rounded-bl-2xl",
                    "right-6 bottom-6 border-r-2 border-b-2 rounded-br-2xl",
                  ].map((c) => (
                    <span key={c} className={`pointer-events-none absolute hidden size-10 border-saffron/40 sm:block ${c}`} />
                  ))}
                  <div className="relative flex flex-col items-center text-center">
                    <motion.div
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                      className="grid size-20 place-items-center rounded-3xl border hairline bg-ink-3 lg:size-24"
                    >
                      <Camera className="size-9 text-saffron lg:size-11" />
                    </motion.div>
                    <p className="mt-6 font-serif text-3xl lg:text-4xl">{t.scan.dropTitle}</p>
                    <p className="mt-2 text-sm text-muted">{t.scan.dropSub}</p>
                    <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:flex-row">
                      <button
                        onClick={takePhoto}
                        className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-saffron px-5 py-3.5 font-medium text-ink shadow-[0_10px_40px_-10px_rgba(233,162,59,0.7)] transition-transform hover:scale-[1.03]"
                      >
                        <Camera className="size-5" /> {t.scan.camera}
                      </button>
                      <button
                        onClick={() => galleryRef.current?.click()}
                        className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border hairline px-5 py-3.5 transition-colors hover:bg-cream/5"
                      >
                        <ImageUp className="size-5" /> {t.scan.gallery}
                      </button>
                    </div>
                    {platform.aiCostEstimate !== null && (
                      <p className="mt-4 flex items-center gap-1.5 text-xs text-faint">
                        <Zap className="size-3.5 text-saffron" /> {t.scan.aiCost(platform.aiCostEstimate)}
                      </p>
                    )}
                    <button
                      onClick={() => setState({ phase: "demo" })}
                      className="mt-6 flex items-center gap-1.5 text-sm text-muted underline-offset-4 hover:text-cream hover:underline"
                    >
                      <Sparkles className="size-4 text-saffron" /> {t.scan.demo}
                    </button>
                  </div>
                </motion.div>

                {/* Photo tips */}
                <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                  {t.scan.tips.map((tip, i) => {
                    const Icon = TIP_ICONS[i];
                    return (
                      <motion.li
                        key={i}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 + i * 0.08, duration: 0.6, ease: EASE }}
                        className="flex gap-3 rounded-2xl border hairline bg-ink-2/50 p-4"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-saffron/10">
                          <Icon className="size-4 text-saffron" />
                        </span>
                        <span>
                          <span className="block text-sm font-medium">{tip.title}</span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted">{tip.text}</span>
                        </span>
                      </motion.li>
                    );
                  })}
                </ul>
                </>
                )}
              </div>

              <aside className="space-y-6 lg:sticky lg:top-[calc(var(--header-h,61px)+1.5rem)] lg:self-start lg:pt-4">
                <Panel title={t.scan.translateTo}>
                  <div className="flex flex-wrap gap-2">
                    {LOCALES.map((l) => (
                      <button
                        key={l.code}
                        onClick={() => chooseTarget(l.target)}
                        className={`rounded-full border px-3.5 py-1.5 text-sm transition-all ${
                          target === l.target ? "border-saffron bg-saffron text-ink" : "hairline text-muted hover:text-cream"
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </Panel>

                <Panel
                  title={t.scan.myAllergies}
                  hint={
                    allergies.length + customAllergies.length
                      ? t.scan.selected(allergies.length + customAllergies.length)
                      : t.scan.allergiesHint
                  }
                >
                  <AllergyPicker
                    allergies={allergies}
                    custom={customAllergies}
                    onToggle={toggleAllergy}
                    onAddCustom={addCustomAllergy}
                    onRemoveCustom={removeCustomAllergy}
                  />
                </Panel>

                {recent.length > 0 && (
                  <Panel
                    title={t.scan.recent}
                    action={
                      <button
                        onClick={() => {
                          history.clear();
                          setRecent([]);
                        }}
                        className="text-faint transition-colors hover:text-tomato"
                        aria-label={t.scan.clearHistory}
                        title={t.scan.clearHistory}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    }
                  >
                    <ul className="-mx-2 space-y-1">
                      {recent.map((h) => (
                        <li key={h.id}>
                          <button
                            onClick={() => setState({ phase: "result", result: h.result })}
                            className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-cream/5"
                          >
                            <Clock className="size-4 shrink-0 text-faint" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm">{h.result.restaurant_name ?? h.result.cuisine}</span>
                              <span className="block truncate text-xs text-faint">
                                {h.result.country ?? h.result.source_language} ·{" "}
                                {new Date(h.date).toLocaleDateString(dateLocale, { day: "numeric", month: "short" })}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </Panel>
                )}
              </aside>
            </div>
          </motion.main>
        )}

        {state.phase === "loading" && (
          <motion.main key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <Analyzing image={state.image} onCancel={reset} />
          </motion.main>
        )}

        {state.phase === "error" && (
          <motion.main
            key="error"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mx-auto flex max-w-md flex-col items-center px-4 py-28 text-center"
          >
            <div className="grid size-16 place-items-center rounded-2xl bg-tomato/15">
              <TriangleAlert className="size-8 text-tomato" />
            </div>
            <h2 className="mt-6 font-serif text-4xl">{t.scan.errorTitle}</h2>
            <p className="mt-3 text-muted">{t.errors[state.code]}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button onClick={reset} className="rounded-full bg-saffron px-5 py-3 font-medium text-ink">
                {t.scan.retry}
              </button>
              <button onClick={() => setState({ phase: "demo" })} className="rounded-full border hairline px-5 py-3">
                {t.scan.seeExample}
              </button>
            </div>
          </motion.main>
        )}

        {(state.phase === "result" || state.phase === "demo") && (
          <motion.main key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <Results result={state.phase === "demo" ? getDemo(locale) : state.result} allergies={allergies} customAllergies={customAllergies} />
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  );
}

function Panel({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border hairline bg-ink-2/60 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">{title}</h2>
        {action ?? (hint && <span className="text-right text-xs text-faint">{hint}</span>)}
      </div>
      {children}
    </section>
  );
}
