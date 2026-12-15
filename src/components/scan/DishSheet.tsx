"use client";

import { AnimatePresence, motion, useDragControls } from "motion/react";
import { useEffect } from "react";
import { CircleHelp, Flame, Info, Leaf, ShieldAlert, ShieldCheck, Star, Volume2, Wheat, X } from "lucide-react";
import { isContentUnknown } from "@/lib/ai/certainty";
import { EASE } from "@/components/motion";
import { lockScroll, unlockScroll } from "@/lib/lenis";
import { ALLERGEN_EMOJI } from "@/lib/allergens";
import { useI18n } from "@/i18n/I18nProvider";
import type { AllergenId } from "@/lib/schema";
import type { DishRef } from "./Results";

export default function DishSheet({
  item,
  conflicts,
  customConflicts,
  onClose,
}: {
  item: DishRef | null;
  conflicts: AllergenId[];
  customConflicts: string[];
  onClose: () => void;
}) {
  const { t } = useI18n();
  const drag = useDragControls();
  const isOpen = item !== null;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    lockScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [isOpen, onClose]);

  const speak = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.6 }}
            transition={{ duration: 0.55, ease: EASE }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
            data-lenis-prevent
            className="relative max-h-[88dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-[2rem] border hairline bg-ink-2 shadow-2xl sm:rounded-[2rem]"
          >
            {/* Drag handle: the only place a swipe-down closes the sheet, so the content can scroll freely */}
            <div
              onPointerDown={(e) => drag.start(e)}
              className="sticky top-0 z-10 flex cursor-grab touch-none justify-center bg-gradient-to-b from-ink-2 via-ink-2/90 to-transparent pb-5 pt-3 sm:hidden"
            >
              <span className="h-1.5 w-12 rounded-full bg-cream/20" />
            </div>
            <button
              onClick={onClose}
              className="absolute right-5 top-5 z-20 grid size-9 place-items-center rounded-full bg-cream/10 transition-colors hover:bg-cream/20"
              aria-label={t.dish.close}
            >
              <X className="size-4" />
            </button>

            <div className="px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-2 sm:px-10 sm:pt-10">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-faint">{item.section}</p>
              <h2 className="mt-3 pr-10 font-serif text-[clamp(2rem,8vw,2.6rem)] leading-[1.02] break-words">{item.dish.name_translated}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="font-serif text-xl italic text-cream/70">{item.dish.name_original}</span>
                {item.dish.pronunciation && (
                  <button
                    onClick={() => speak(item.dish.name_original)}
                    className="flex items-center gap-1.5 rounded-full bg-saffron/10 px-3 py-1 font-mono text-xs text-saffron transition-colors hover:bg-saffron/20"
                  >
                    <Volume2 className="size-3.5" /> {item.dish.pronunciation}
                  </button>
                )}
                {item.dish.price && <span className="ml-auto font-serif text-2xl text-saffron">{item.dish.price}</span>}
              </div>

              <p className="mt-6 text-lg leading-relaxed text-cream/85">{item.dish.description}</p>

              {item.dish.local_favorite || item.dish.local_note ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.6, ease: EASE }}
                  className="mt-6 rounded-2xl border border-saffron/25 bg-saffron/[0.08] p-5"
                >
                  <p className="flex items-center gap-2 text-sm font-medium text-saffron">
                    <Star className="size-4 fill-saffron" /> {item.dish.local_favorite ? t.dish.localFavorite : t.dish.localTip}
                  </p>
                  {item.dish.local_note && <p className="mt-2 leading-relaxed text-cream/85">{item.dish.local_note}</p>}
                </motion.div>
              ) : null}

              <Block title={t.dish.ingredients} delay={0.2}>
                {isContentUnknown(item.dish) || item.dish.ingredients.length === 0 ? (
                  <p className="text-sm text-muted">{t.dish.ingredientsUnknown}</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {item.dish.ingredients.map((x, i) => (
                      <span key={i} className="rounded-full border hairline bg-ink-3 px-3 py-1.5 text-sm">
                        {x}
                      </span>
                    ))}
                  </div>
                )}
              </Block>

              <Block title={t.dish.allergens} delay={0.25}>
                {isContentUnknown(item.dish) ? (
                  // Undisclosed contents: no allergen is shown as contained, and no "none found" either
                  <div className="rounded-xl border border-saffron/40 bg-saffron/10 px-4 py-3">
                    <p className="flex items-center gap-2 text-sm font-medium text-saffron">
                      <CircleHelp className="size-4" /> {t.results.unknownAllergens}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-cream/80">{t.dish.unknownText}</p>
                  </div>
                ) : (
                  <>
                {customConflicts.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-2">
                    {customConflicts.map((c) => (
                      <span
                        key={c}
                        className="flex items-center gap-2 rounded-xl border border-tomato/50 bg-tomato/15 px-3 py-2.5 text-sm"
                      >
                        {c}
                        <ShieldAlert className="size-4 text-tomato" />
                      </span>
                    ))}
                  </div>
                )}
                {item.dish.allergens.length === 0 ? (
                  // Partly recognised offline: finding no allergen proves nothing, the precaution below says so
                  !item.dish.partial && <p className="flex items-center gap-2 text-sm text-basil">
                    <ShieldCheck className="size-4" /> {t.dish.noAllergens}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {item.dish.allergens.map((a) => {
                      const hit = conflicts.includes(a);
                      return (
                        <div
                          key={a}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${
                            hit ? "border-tomato/50 bg-tomato/15" : "hairline bg-ink-3 text-muted"
                          }`}
                        >
                          <span>{ALLERGEN_EMOJI[a]}</span>
                          {t.allergenNames[a]}
                          {hit && <ShieldAlert className="ml-auto size-4 text-tomato" />}
                        </div>
                      );
                    })}
                  </div>
                )}
                  </>
                )}
                {/* Precaution, kept separate from the confirmed allergens above */}
                {item.dish.allergen_note && (
                  <div className="mt-3">
                    <p className="mb-1 font-mono text-[11px] uppercase tracking-[0.18em] text-faint">{t.dish.precaution}</p>
                    <p className="flex items-start gap-2 text-sm leading-relaxed text-saffron/90">
                      <Info className="mt-0.5 size-4 shrink-0" /> {item.dish.allergen_note}
                    </p>
                  </div>
                )}
              </Block>

              <Block title={t.dish.summary} delay={0.3}>
                {isContentUnknown(item.dish) || item.dish.partial ? (
                  <p className="flex items-center gap-2 text-sm text-muted">
                    <CircleHelp className="size-4" /> {t.dish.dietUnknown}
                  </p>
                ) : (
                <div className="flex flex-wrap gap-2 text-sm">
                  <Tag on={item.dish.dietary.vegetarian} icon={Leaf} label={t.dish.vegetarian} />
                  <Tag on={item.dish.dietary.vegan} icon={Leaf} label={t.dish.vegan} />
                  <Tag on={item.dish.dietary.gluten_free} icon={Wheat} label={t.dish.glutenFree} />
                  <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${item.dish.spice === "none" ? "bg-cream/5 text-muted" : "bg-tomato/15 text-tomato"}`}>
                    <Flame className="size-3.5" /> {t.spice[item.dish.spice]}
                  </span>
                </div>
                )}
              </Block>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Block({ title, delay, children }: { title: string; delay: number; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.6, ease: EASE }}
      className="mt-7"
    >
      <h3 className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-faint">{title}</h3>
      {children}
    </motion.div>
  );
}

function Tag({ on, icon: Icon, label }: { on: boolean; icon: React.ElementType; label: string }) {
  return (
    <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${on ? "bg-basil/15 text-basil" : "bg-cream/5 text-faint line-through"}`}>
      <Icon className="size-3.5" /> {label}
    </span>
  );
}
