"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { BookOpen, CircleHelp, Flame, Globe2, Info, Leaf, Lightbulb, MapPin, Search, ShieldAlert, Star, Wheat, X, Zap } from "lucide-react";
import { EASE, Reveal, SplitText } from "@/components/motion";
import { ALLERGEN_EMOJI } from "@/lib/allergens";
import { useI18n } from "@/i18n/I18nProvider";
import type { AllergenId, Dish, MenuResult } from "@/lib/schema";
import DishSheet from "./DishSheet";
import { customHits } from "@/lib/customAllergies";
import { isContentUnknown } from "@/lib/ai/certainty";

type Filter = "all" | "local" | "vegetarian" | "vegan" | "gluten_free" | "safe";

const FILTERS: { id: Filter; icon?: React.ElementType }[] = [
  { id: "all" },
  { id: "local", icon: Star },
  { id: "safe", icon: ShieldAlert },
  { id: "vegetarian", icon: Leaf },
  { id: "vegan", icon: Leaf },
  { id: "gluten_free", icon: Wheat },
];

export type DishRef = { key: string; dish: Dish; section: string };

export default function Results({
  result,
  allergies,
  customAllergies,
}: {
  result: MenuResult;
  allergies: AllergenId[];
  customAllergies: string[];
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<DishRef | null>(null);
  const closeSheet = useCallback(() => setOpen(null), []);

  // A dish with undisclosed contents has no confirmed allergens: it is "unknown", never "contains"
  const conflicts = (d: Dish) => (isContentUnknown(d) ? [] : d.allergens.filter((a) => allergies.includes(a)));
  const customConflicts = (d: Dish) => (isContentUnknown(d) ? [] : customHits(d, customAllergies));
  const hasConflict = (d: Dish) => conflicts(d).length > 0 || customConflicts(d).length > 0;
  const hasAnyAllergy = allergies.length + customAllergies.length > 0;

  const allDishes: DishRef[] = useMemo(
    () =>
      result.sections.flatMap((s, si) =>
        s.dishes.map((dish, di) => ({ key: `${si}-${di}`, dish, section: s.title_translated })),
      ),
    [result],
  );

  const flagged = allDishes.filter((d) => hasConflict(d.dish)).length;
  const unknownCount = allDishes.filter((d) => isContentUnknown(d.dish)).length;
  // Decoded offline from a few recognised words: the allergens shown may be incomplete
  const partialCount = allDishes.filter((d) => d.dish.partial).length;

  const matches = (d: Dish) => {
    const q = query.trim().toLowerCase();
    if (q && !`${d.name_original} ${d.name_translated} ${d.ingredients.join(" ")}`.toLowerCase().includes(q)) return false;
    switch (filter) {
      case "local":
        return d.local_favorite;
      case "vegetarian":
        return d.dietary.vegetarian;
      case "vegan":
        return d.dietary.vegan;
      case "gluten_free":
        return d.dietary.gluten_free;
      case "safe":
        // Unknown contents can't be confirmed safe
        return !hasConflict(d) && !isContentUnknown(d) && !d.partial;
      default:
        return true;
    }
  };

  // The model may echo a pick's name slightly differently (spacing, brackets, translated name),
  // so match exactly first, then loosely; drop picks that point at no dish and duplicates.
  const picks = useMemo(() => {
    const norm = (s: string) => s.toLowerCase().normalize("NFKC").replace(/[\s()（）・,.'"-]/g, "");
    const find = (name: string) => {
      const n = norm(name);
      if (!n) return undefined;
      return (
        allDishes.find((d) => norm(d.dish.name_original) === n || norm(d.dish.name_translated) === n) ??
        allDishes.find((d) => norm(d.dish.name_original).includes(n) || n.includes(norm(d.dish.name_original)))
      );
    };
    const seen = new Set<string>();
    return result.local_picks.flatMap((p) => {
      const ref = find(p.dish_name_original);
      if (!ref || seen.has(ref.key)) return [];
      seen.add(ref.key);
      return [{ ...p, ref }];
    });
  }, [result, allDishes]);

  // Recommendations obey the same filters as the main list (incl. "Safe for me")
  const visiblePicks = picks.filter((p) => matches(p.ref.dish));

  const visibleSections = result.sections
    .map((s, si) => ({
      ...s,
      si,
      items: s.dishes.map((dish, di) => ({ key: `${si}-${di}`, dish, section: s.title_translated })).filter((d) => matches(d.dish)),
    }))
    .filter((s) => s.items.length > 0);

  return (
    <div className="pb-28">
      {/* Header */}
      <section className="relative overflow-hidden px-4 pb-14 pt-14">
        <div className="pointer-events-none absolute left-1/2 top-[-40%] h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(233,162,59,0.14),transparent_65%)]" />
        <div className="relative mx-auto max-w-[100rem] lg:px-6">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="font-mono text-xs uppercase tracking-[0.2em] text-saffron"
          >
            {result.cuisine}
          </motion.p>
          <h1 className="mt-4 font-serif text-[clamp(2.8rem,7vw,5.6rem)] leading-[0.95] tracking-tight">
            <SplitText
              key={result.restaurant_name ?? t.results.fallbackTitle}
              text={result.restaurant_name ?? t.results.fallbackTitle}
              animateOnMount
              delay={0.1}
            />
          </h1>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted"
          >
            {result.country && (
              <span className="flex items-center gap-1.5">
                <MapPin className="size-4 text-faint" /> {result.country}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Globe2 className="size-4 text-faint" /> {t.results.from(result.source_language)}
            </span>
            <span>{t.results.dishes(allDishes.length)}</span>
            {result.source === "dictionary" && (
              <span className="flex items-center gap-1.5 text-basil">
                <BookOpen className="size-4" /> {t.results.offlineBadge}
              </span>
            )}
            {typeof result.energy_used === "number" && (
              <span className="flex items-center gap-1.5">
                <Zap className="size-4 text-faint" /> {t.results.energyUsed(result.energy_used)}
              </span>
            )}
          </motion.div>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.9, ease: EASE }}
            className="mt-6 max-w-3xl text-lg leading-relaxed text-cream/80"
          >
            {result.summary}
          </motion.p>

          {hasAnyAllergy && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75, duration: 0.8, ease: EASE }}
              className={`mt-8 flex flex-wrap items-center gap-4 rounded-2xl border px-5 py-4 ${
                flagged
                  ? "border-tomato/30 bg-tomato/10"
                  : unknownCount + partialCount
                    ? "border-saffron/30 bg-saffron/10"
                    : "border-basil/30 bg-basil/10"
              }`}
            >
              <ShieldAlert className={`size-5 ${flagged ? "text-tomato" : unknownCount + partialCount ? "text-saffron" : "text-basil"}`} />
              <div className="flex-1 space-y-1 text-sm">
                {flagged > 0 && (
                  <p>
                    {t.results.flagged(
                      flagged,
                      allDishes.length,
                      [...allergies.map((a) => t.allergenNames[a]), ...customAllergies].join(", "),
                    )}
                  </p>
                )}
                {unknownCount > 0 && <p>{t.results.unknownCount(unknownCount)}</p>}
                {partialCount > 0 && <p>{t.results.partialCount(partialCount)}</p>}
                {flagged === 0 && unknownCount === 0 && partialCount === 0 && <p>{t.results.noneFlagged}</p>}
              </div>
              {flagged + unknownCount + partialCount > 0 && (
                <button
                  onClick={() => setFilter(filter === "safe" ? "all" : "safe")}
                  className="rounded-full bg-cream px-4 py-1.5 text-sm font-medium text-ink"
                >
                  {filter === "safe" ? t.results.showAll : t.results.hide}
                </button>
              )}
            </motion.div>
          )}
        </div>
      </section>

      {/* Local picks */}
      {visiblePicks.length > 0 && (
        <section className="px-4 pb-16">
          <div className="mx-auto max-w-[100rem] lg:px-6">
            <Reveal>
              <h2 className="flex items-center gap-2.5 font-serif text-3xl">
                <Star className="size-5 fill-saffron text-saffron" /> {t.results.localPicks}
              </h2>
            </Reveal>
            <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2" data-lenis-prevent-horizontal>
              {visiblePicks.map((p, i) => (
                <motion.button
                  key={p.ref.key}
                  initial={{ opacity: 0, x: 40 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.8, ease: EASE }}
                  whileHover={{ y: -6 }}
                  onClick={() => setOpen(p.ref)}
                  className="group relative w-[300px] shrink-0 snap-start overflow-hidden rounded-3xl border border-saffron/20 bg-gradient-to-br from-saffron/[0.13] via-ink-2 to-ink-2 p-6 text-left sm:w-[340px]"
                >
                  <span className="absolute right-5 top-4 font-serif text-6xl text-saffron/20 transition-colors group-hover:text-saffron/35">
                    {i + 1}
                  </span>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-saffron/80">{p.ref.dish.name_original}</p>
                  <p className="mt-2 pr-10 font-serif text-2xl leading-tight">{p.ref.dish.name_translated}</p>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{p.reason}</p>
                  {p.ref.dish.price && <p className="mt-4 text-sm text-cream/70">{p.ref.dish.price}</p>}
                  {hasConflict(p.ref.dish) && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-tomato">
                      <ShieldAlert className="size-3.5" /> {t.results.contains}:{" "}
                      {[...conflicts(p.ref.dish).map((a) => t.allergenNames[a]), ...customConflicts(p.ref.dish)].join(", ")}
                    </p>
                  )}
                  {hasAnyAllergy && !hasConflict(p.ref.dish) && (isContentUnknown(p.ref.dish) || p.ref.dish.partial) && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-saffron">
                      <CircleHelp className="size-3.5" /> {t.results.unknownAllergens}
                    </p>
                  )}
                </motion.button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Toolbar */}
      <div className="glass sticky top-[var(--header-h,61px)] z-30 border-y hairline">
        <div className="mx-auto max-w-[100rem] px-4 sm:px-6 lg:px-10 py-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <label className="relative flex items-center md:w-72">
              <Search className="pointer-events-none absolute left-3.5 size-4 text-faint" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.results.search}
                className="w-full rounded-full border hairline bg-ink-2 py-2.5 pl-10 pr-9 text-base outline-none sm:text-sm transition-colors placeholder:text-faint focus:border-saffron/50"
              />
              {query && (
                <button onClick={() => setQuery("")} className="absolute right-3 text-faint hover:text-cream" aria-label={t.results.clearSearch}>
                  <X className="size-4" />
                </button>
              )}
            </label>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" data-lenis-prevent-horizontal>
              {FILTERS.filter((f) => f.id !== "safe" || hasAnyAllergy).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className="relative shrink-0 rounded-full px-3.5 py-2 text-sm transition-colors"
                >
                  {filter === f.id && (
                    <motion.span layoutId="filter-pill" className="absolute inset-0 rounded-full bg-cream" transition={{ type: "spring", bounce: 0.2, duration: 0.5 }} />
                  )}
                  <span className={`relative flex items-center gap-1.5 ${filter === f.id ? "text-ink" : "text-muted hover:text-cream"}`}>
                    {f.icon && <f.icon className="size-3.5" />}
                    {t.results.filters[f.id]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="mx-auto max-w-[100rem] px-4 sm:px-6 lg:px-10">
        {visibleSections.length === 0 && (
          <p className="py-24 text-center text-muted">{t.results.noMatches}</p>
        )}
        {visibleSections.map((s) => (
          <section key={s.si} className="pt-16">
            <Reveal>
              <div className="flex items-end justify-between gap-4 border-b hairline pb-4">
                <div>
                  <p className="font-serif text-lg italic text-faint">{s.title_original}</p>
                  <h2 className="font-serif text-4xl">{s.title_translated}</h2>
                </div>
                <span className="font-mono text-xs text-faint">{s.items.length}</span>
              </div>
            </Reveal>
            <motion.div layout className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {s.items.map((item, i) => (
                  <DishCard
                    key={item.key}
                    item={item}
                    index={i}
                    conflicts={conflicts(item.dish)}
                    custom={customConflicts(item.dish)}
                    onOpen={() => setOpen(item)}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          </section>
        ))}

        {/* Tips */}
        {result.ordering_tips.length > 0 && (
          <section className="mt-24">
            <Reveal>
              <div className="relative overflow-hidden rounded-[2rem] border hairline bg-ink-2 p-8 sm:p-12">
                <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-saffron/10 blur-3xl" />
                <h2 className="relative flex items-center gap-3 font-serif text-4xl">
                  <Lightbulb className="size-7 shrink-0 text-saffron" /> {t.results.tipsTitle}
                </h2>
                <ol className="relative mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
                  {result.ordering_tips.map((tip, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.08, duration: 0.7, ease: EASE }}
                      className="flex gap-4"
                    >
                      <span className="font-serif text-3xl leading-none text-saffron">{String(i + 1).padStart(2, "0")}</span>
                      <p className="leading-relaxed text-cream/85">{tip}</p>
                    </motion.li>
                  ))}
                </ol>
              </div>
            </Reveal>
          </section>
        )}

        <p className="mt-10 text-center text-xs text-faint">
          {t.results.disclaimer}
        </p>
      </div>

      <DishSheet
        item={open}
        conflicts={open ? conflicts(open.dish) : []}
        customConflicts={open ? customConflicts(open.dish) : []}
        onClose={closeSheet}
      />
    </div>
  );
}

function DishCard({
  item,
  index,
  conflicts,
  custom,
  onOpen,
}: {
  item: DishRef;
  index: number;
  conflicts: AllergenId[];
  custom: string[];
  onOpen: () => void;
}) {
  const { t } = useI18n();
  const d = item.dish;
  const unknown = isContentUnknown(d);
  const warn = conflicts.length > 0 || custom.length > 0;
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay: (index % 4) * 0.06, ease: EASE }}
      whileHover={{ y: -3 }}
      onClick={onOpen}
      className={`group relative flex flex-col rounded-3xl border p-6 text-left transition-colors duration-300 ${
        warn
          ? "border-tomato/35 bg-tomato/[0.06] hover:bg-tomato/[0.1]"
          : unknown
            ? "border-saffron/30 bg-saffron/[0.04] hover:bg-saffron/[0.08]"
            : "hairline bg-ink-2/60 hover:bg-ink-2"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-mono text-[11px] uppercase tracking-wider text-faint">{d.name_original}</p>
          <h3 className="mt-1.5 font-serif text-2xl leading-tight">{d.name_translated}</h3>
        </div>
        {d.price && <span className="shrink-0 font-serif text-xl text-saffron">{d.price}</span>}
      </div>
      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">{d.description}</p>
      <div className="mt-5 flex flex-wrap items-center gap-1.5">
        {d.local_favorite && (
          <span className="flex items-center gap-1 rounded-full bg-saffron/15 px-2.5 py-1 text-xs text-saffron">
            <Star className="size-3 fill-saffron" /> {t.results.localBadge}
          </span>
        )}
        {unknown ? (
          <span className="flex items-center gap-1 rounded-full bg-saffron/15 px-2.5 py-1 text-xs font-medium text-saffron">
            <CircleHelp className="size-3" /> {t.results.unknownAllergens}
          </span>
        ) : d.dietary.vegan ? (
          <span className="rounded-full bg-basil/15 px-2.5 py-1 text-xs text-basil">{t.dish.vegan}</span>
        ) : (
          d.dietary.vegetarian && <span className="rounded-full bg-basil/15 px-2.5 py-1 text-xs text-basil">{t.dish.vegetarian}</span>
        )}
        {d.spice !== "none" && (
          <span className="flex items-center gap-0.5 rounded-full bg-tomato/10 px-2 py-1 text-xs text-tomato">
            {Array.from({ length: d.spice === "mild" ? 1 : d.spice === "medium" ? 2 : 3 }).map((_, i) => (
              <Flame key={i} className="size-3" />
            ))}
          </span>
        )}
        <span className="ml-auto flex gap-1">
          {!unknown && d.allergens.map((a) => (
            <span
              key={a}
              title={t.allergenNames[a]}
              className={`grid size-7 place-items-center rounded-full text-sm ${
                conflicts.includes(a) ? "bg-tomato/25 ring-1 ring-tomato/60" : "bg-cream/5"
              }`}
            >
              {ALLERGEN_EMOJI[a]}
            </span>
          ))}
        </span>
      </div>
      {warn && (
        <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-tomato">
          <ShieldAlert className="size-3.5" /> {t.results.contains}: {[...conflicts.map((a) => t.allergenNames[a]), ...custom].join(", ")}
        </p>
      )}
      {/* Precaution stays separate from confirmed allergens */}
      {(d.allergen_note || unknown) && (
        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-saffron/90">
          <Info className="mt-px size-3.5 shrink-0" /> {d.allergen_note || t.dish.unknownText}
        </p>
      )}
    </motion.button>
  );
}
