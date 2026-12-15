"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useMemo, useState } from "react";
import { BookOpen, ClipboardList, Info, Search, ShieldAlert, Wand2, X } from "lucide-react";
import { EASE } from "@/components/motion";
import { ALLERGEN_EMOJI } from "@/lib/allergens";
import { normalize } from "@/lib/customAllergies";
import type { AllergenId, MenuResult } from "@/lib/schema";
import { CUISINES } from "@/lib/dictionary/terms";
import {
  DISHES,
  INGREDIENTS,
  decodeText,
  dishFacts,
  ingForeignNames,
  ingName,
  search,
  type DishEntry,
  type Ingredient,
  type SearchHit,
} from "@/lib/dictionary";
import { useI18n } from "@/i18n/I18nProvider";

type Props = {
  allergies: AllergenId[];
  customAllergies: string[];
  onDecoded: (result: MenuResult) => void;
};

/**
 * The free, offline core of the app: a food dictionary to look up any dish or ingredient word,
 * and a decoder for typed or pasted menu text. Runs entirely on the device (no AI, no Energy).
 */
export default function Dictionary({ allergies, customAllergies, onDecoded }: Props) {
  const { t, locale } = useI18n();
  const [tab, setTab] = useState<"lookup" | "decode">("lookup");

  return (
    <section className="rounded-[2rem] border hairline bg-ink-2/60 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-3xl">
            <BookOpen className="size-6 text-saffron" /> {t.dictionary.title}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-muted">{t.dictionary.sub(DISHES.length, INGREDIENTS.length)}</p>
        </div>
        <span className="rounded-full bg-basil/15 px-3 py-1 text-xs font-medium text-basil">{t.dictionary.freeBadge}</span>
      </div>

      <div role="tablist" className="mt-5 inline-flex rounded-full border hairline p-1">
        {(["lookup", "decode"] as const).map((id) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className="relative rounded-full px-4 py-2 text-sm transition-colors"
          >
            {tab === id && (
              <motion.span layoutId="dict-tab" className="absolute inset-0 rounded-full bg-cream" transition={{ type: "spring", bounce: 0.2, duration: 0.5 }} />
            )}
            <span className={`relative flex items-center gap-1.5 ${tab === id ? "text-ink" : "text-muted hover:text-cream"}`}>
              {id === "lookup" ? <Search className="size-4" /> : <ClipboardList className="size-4" />}
              {id === "lookup" ? t.dictionary.tabLookup : t.dictionary.tabDecode}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === "lookup" ? (
          <Lookup allergies={allergies} customAllergies={customAllergies} />
        ) : (
          <Decode
            onDecode={(text) => {
              const result = decodeText(text, locale, t.dictionary);
              if (result) onDecoded(result);
              return result !== null;
            }}
          />
        )}
      </div>
    </section>
  );
}

function Lookup({ allergies, customAllergies }: { allergies: AllergenId[]; customAllergies: string[] }) {
  const { t, locale } = useI18n();
  const inputId = useId();
  const [query, setQuery] = useState("");
  const hits = useMemo(() => search(query, locale), [query, locale]);
  const trimmed = query.trim();

  return (
    <div>
      <label htmlFor={inputId} className="sr-only">
        {t.dictionary.searchPlaceholder}
      </label>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-4 size-4 text-faint" />
        <input
          id={inputId}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.dictionary.searchPlaceholder}
          autoComplete="off"
          spellCheck={false}
          className="w-full rounded-full border hairline bg-ink py-3 pl-11 pr-10 text-base outline-none transition-colors placeholder:text-faint focus:border-saffron/50"
        />
        {query && (
          <button onClick={() => setQuery("")} aria-label={t.results.clearSearch} className="absolute right-3 text-faint hover:text-cream">
            <X className="size-4" />
          </button>
        )}
      </div>

      {trimmed.length < 2 ? (
        <div className="mt-4">
          <p className="text-xs text-faint">{t.dictionary.searchHint}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {t.dictionary.examples.map((ex) => (
              <button
                key={ex}
                onClick={() => setQuery(ex)}
                className="rounded-full border hairline px-3 py-1.5 text-sm text-muted transition-colors hover:text-cream"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      ) : hits.length === 0 ? (
        <p className="mt-5 text-sm text-muted">{t.dictionary.noResults(trimmed)}</p>
      ) : (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {hits.map((h) => (
              <motion.li
                key={h.kind === "dish" ? `d-${h.dish.id}` : `i-${h.ing.id}`}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                <HitCard hit={h} allergies={allergies} customAllergies={customAllergies} onPick={setQuery} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

/** Which of the user's custom allergies appear among these ingredient names (any language). */
function customMatches(ings: Ingredient[], custom: string[]) {
  if (!custom.length) return [];
  const names = ings.flatMap((i) => Object.values(i.names).flat()).map(normalize);
  return custom.filter((c) => {
    const n = normalize(c);
    return n.length >= 3 && names.some((x) => x.includes(n));
  });
}

function AllergenRow({ list, conflicts }: { list: AllergenId[]; conflicts: AllergenId[] }) {
  const { t } = useI18n();
  if (!list.length) return <p className="text-xs text-faint">{t.dish.noAllergens}</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((a) => (
        <span
          key={a}
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${
            conflicts.includes(a) ? "bg-tomato/20 text-tomato ring-1 ring-tomato/50" : "bg-cream/5 text-muted"
          }`}
        >
          <span aria-hidden>{ALLERGEN_EMOJI[a]}</span> {t.allergenNames[a]}
        </span>
      ))}
    </div>
  );
}

function HitCard({
  hit,
  allergies,
  customAllergies,
  onPick,
}: {
  hit: SearchHit;
  allergies: AllergenId[];
  customAllergies: string[];
  onPick: (q: string) => void;
}) {
  const { t, locale } = useI18n();

  if (hit.kind === "dish") {
    const d: DishEntry = hit.dish;
    const facts = dishFacts(d);
    const conflicts = facts.allergens.filter((a) => allergies.includes(a));
    const custom = customMatches(facts.ingredients, customAllergies);
    const warn = conflicts.length + custom.length > 0;
    const [name, description] = d.t[locale];
    return (
      <article className={`h-full rounded-3xl border p-5 ${warn ? "border-tomato/35 bg-tomato/[0.06]" : "hairline bg-ink/40"}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-wider text-faint">{d.names[0]}</p>
            <h3 className="mt-1 font-serif text-2xl leading-tight">{name}</h3>
          </div>
          <span className="shrink-0 rounded-full border hairline px-2.5 py-1 text-[11px] text-muted">{CUISINES[d.cuisine].country[locale]}</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
        <p className="mt-4 text-[11px] uppercase tracking-wider text-faint">{t.dictionary.typicalIngredients}</p>
        <p className="mt-1 text-sm text-cream/85">{facts.ingredients.map((i) => ingName(i, locale)).join(", ")}</p>
        <div className="mt-4">
          <AllergenRow list={facts.allergens} conflicts={conflicts} />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {facts.dietary.vegan ? (
            <span className="rounded-full bg-basil/15 px-2.5 py-1 text-xs text-basil">{t.dish.vegan}</span>
          ) : (
            facts.dietary.vegetarian && <span className="rounded-full bg-basil/15 px-2.5 py-1 text-xs text-basil">{t.dish.vegetarian}</span>
          )}
          {facts.dietary.gluten_free && <span className="rounded-full bg-basil/15 px-2.5 py-1 text-xs text-basil">{t.dish.glutenFree}</span>}
          {d.local && <span className="rounded-full bg-saffron/15 px-2.5 py-1 text-xs text-saffron">{t.results.localBadge}</span>}
        </div>
        {warn && (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-tomato">
            <ShieldAlert className="size-3.5" /> {t.results.contains}: {[...conflicts.map((a) => t.allergenNames[a]), ...custom].join(", ")}
          </p>
        )}
        {d.varies && (
          <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-saffron/90">
            <Info className="mt-px size-3.5 shrink-0" /> {t.dictionary.variesNote}
          </p>
        )}
      </article>
    );
  }

  const i = hit.ing;
  const conflicts = i.allergens.filter((a) => allergies.includes(a));
  const custom = customMatches([i], customAllergies);
  const warn = conflicts.length + custom.length > 0;
  const usedIn = DISHES.filter((d) => d.ingredients.includes(i.id)).slice(0, 6);
  return (
    <article className={`h-full rounded-3xl border p-5 ${warn ? "border-tomato/35 bg-tomato/[0.06]" : "hairline bg-ink/40"}`}>
      <p className="font-mono text-[11px] uppercase tracking-wider text-faint">{t.dictionary.ingredient}</p>
      <h3 className="mt-1 font-serif text-2xl leading-tight">{ingName(i, locale)}</h3>
      <p className="mt-3 text-[11px] uppercase tracking-wider text-faint">{t.dictionary.onMenus}</p>
      <ul className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        {ingForeignNames(i, locale).map((n) => (
          <li key={n.lang} className="flex gap-2">
            <span className="w-6 shrink-0 font-mono text-[11px] uppercase leading-5 text-faint">{n.lang}</span>
            <span className="text-cream/85">{n.name}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <AllergenRow list={i.allergens} conflicts={conflicts} />
      </div>
      {warn && (
        <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-tomato">
          <ShieldAlert className="size-3.5" /> {t.results.contains}: {[...conflicts.map((a) => t.allergenNames[a]), ...custom].join(", ")}
        </p>
      )}
      {usedIn.length > 0 && (
        <>
          <p className="mt-4 text-[11px] uppercase tracking-wider text-faint">{t.dictionary.usedIn}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {usedIn.map((d) => (
              <button
                key={d.id}
                onClick={() => onPick(d.names[0])}
                className="rounded-full border hairline px-2.5 py-1 text-xs text-muted transition-colors hover:text-cream"
              >
                {d.t[locale][0]}
              </button>
            ))}
          </div>
        </>
      )}
    </article>
  );
}

function Decode({ onDecode }: { onDecode: (text: string) => boolean }) {
  const { t } = useI18n();
  const inputId = useId();
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);

  const submit = () => {
    const ok = text.trim() ? onDecode(text) : false;
    setFailed(!ok);
  };

  return (
    <div>
      <label htmlFor={inputId} className="text-sm text-muted">
        {t.dictionary.decodeHint}
      </label>
      <textarea
        id={inputId}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setFailed(false);
        }}
        rows={7}
        placeholder={t.dictionary.decodePlaceholder}
        spellCheck={false}
        className="mt-3 w-full resize-y rounded-2xl border hairline bg-ink p-4 font-mono text-base leading-relaxed outline-none transition-colors placeholder:text-faint focus:border-saffron/50 sm:text-sm"
      />
      {failed && <p className="mt-2 text-sm text-tomato">{t.dictionary.decodeEmpty}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={submit}
          className="flex items-center gap-2 rounded-full bg-saffron px-5 py-3 font-medium text-ink transition-transform hover:scale-[1.03]"
        >
          <Wand2 className="size-4" /> {t.dictionary.decodeButton}
        </button>
        <button
          onClick={() => {
            setText(t.dictionary.decodeExample);
            setFailed(false);
          }}
          className="rounded-full border hairline px-4 py-3 text-sm text-muted transition-colors hover:text-cream"
        >
          {t.dictionary.tryExample}
        </button>
      </div>
    </div>
  );
}
