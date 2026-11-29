"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useMemo, useState } from "react";
import { Check, Plus, Search, X } from "lucide-react";
import { EASE } from "@/components/motion";
import { ALLERGEN_EMOJI } from "@/lib/allergens";
import { ALLERGEN_IDS, type AllergenId } from "@/lib/schema";
import { MAX_CUSTOM_ALLERGIES, cleanAllergyInput, normalize } from "@/lib/customAllergies";
import { useI18n } from "@/i18n/I18nProvider";

type Props = {
  allergies: AllergenId[];
  custom: string[];
  onToggle: (id: AllergenId) => void;
  onAddCustom: (name: string) => void;
  onRemoveCustom: (name: string) => void;
};

/** EU-14 allergen chips with a search box; anything not in the list can be added as a custom allergy. */
export default function AllergyPicker({ allergies, custom, onToggle, onAddCustom, onRemoveCustom }: Props) {
  const { t } = useI18n();
  const inputId = useId();
  const [query, setQuery] = useState("");

  const q = normalize(query);
  const cleaned = cleanAllergyInput(query);

  // Standard allergens whose name (in the current language) or id matches what was typed
  const visible = useMemo(
    () => ALLERGEN_IDS.filter((id) => !q || normalize(t.allergenNames[id]).includes(q) || id.includes(q)),
    [q, t],
  );
  const exactStandard = ALLERGEN_IDS.find((id) => normalize(t.allergenNames[id]) === q);
  const alreadyCustom = custom.some((c) => normalize(c) === normalize(cleaned));
  const limitReached = custom.length >= MAX_CUSTOM_ALLERGIES;
  // Offer "Add" only once the text no longer matches any standard allergen (typing "mil" shows Milk, not "Add mil")
  const canAdd = cleaned.length >= 2 && visible.length === 0 && !alreadyCustom && !limitReached;

  const submit = () => {
    // Enter on a search with a single standard match (or an exact name) selects it
    const pick = exactStandard ?? (visible.length === 1 ? visible[0] : undefined);
    if (pick) {
      if (!allergies.includes(pick)) onToggle(pick);
      setQuery("");
    } else if (canAdd) {
      onAddCustom(cleaned);
      setQuery("");
    }
  };

  return (
    <div>
      <label htmlFor={inputId} className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 size-4 text-faint" />
        <input
          id={inputId}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={t.scan.allergySearch}
          enterKeyHint="done"
          autoComplete="off"
          maxLength={60}
          className="w-full rounded-full border hairline bg-ink-3 py-2.5 pl-10 pr-9 text-base outline-none transition-colors placeholder:text-faint focus:border-saffron/50 sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-3 text-faint hover:text-cream"
            aria-label={t.results.clearSearch}
          >
            <X className="size-4" />
          </button>
        )}
      </label>

      {/* Custom allergies the user added */}
      <AnimatePresence initial={false}>
        {custom.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-2 pt-3">
              <AnimatePresence initial={false}>
                {custom.map((c) => (
                  <motion.span
                    key={c}
                    layout
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="flex items-center gap-1 rounded-full border border-tomato/60 bg-tomato/15 py-1 pl-3 pr-1 text-sm text-cream"
                  >
                    {c}
                    <button
                      type="button"
                      onClick={() => onRemoveCustom(c)}
                      aria-label={t.scan.removeAllergy(c)}
                      className="grid size-6 place-items-center rounded-full text-tomato transition-colors hover:bg-tomato/20"
                    >
                      <X className="size-3.5" />
                    </button>
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-3 flex flex-wrap gap-2">
        {visible.map((id) => {
          const on = allergies.includes(id);
          return (
            <motion.button
              key={id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onToggle(id)}
              aria-pressed={on}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                on ? "border-tomato/60 bg-tomato/15 text-cream" : "hairline text-muted hover:text-cream"
              }`}
            >
              <span className="text-base leading-none">{ALLERGEN_EMOJI[id]}</span>
              {t.allergenNames[id]}
              {on && <Check className="size-3.5 text-tomato" />}
            </motion.button>
          );
        })}

        {canAdd && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={submit}
            className="flex items-center gap-1.5 rounded-full border border-dashed border-saffron/60 px-3 py-1.5 text-sm text-saffron transition-colors hover:bg-saffron/10"
          >
            <Plus className="size-3.5" />
            {t.scan.addAllergy(cleaned)}
          </motion.button>
        )}
      </div>

      {q && limitReached && !exactStandard && <p className="mt-3 text-xs text-faint">{t.scan.customLimit(MAX_CUSTOM_ALLERGIES)}</p>}
      {custom.length > 0 && <p className="mt-3 text-xs leading-relaxed text-faint">{t.scan.customNote}</p>}
    </div>
  );
}
