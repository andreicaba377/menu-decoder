import type { AllergenId, MenuResult } from "./schema";
import { platform } from "./platform";

export type HistoryEntry = { id: string; date: number; result: MenuResult };

/** Every key the app persists (the Anna build preloads exactly these). */
export const STORAGE_KEYS = ["md.locale", "md.allergies", "md.customAllergies", "md.target", "md.history"] as const;

/** Anna caps an app's storage at ~256 KB in total; keep the history well below that. */
const MAX_HISTORY_CHARS = 150_000;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = platform.kv.get(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    platform.kv.set(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked — non-essential */
  }
}

export const prefs = {
  getAllergies: () => read<AllergenId[]>("md.allergies", []),
  setAllergies: (a: AllergenId[]) => write("md.allergies", a),
  /** Free-text allergies outside the EU-14 list. */
  getCustomAllergies: () => read<string[]>("md.customAllergies", []),
  setCustomAllergies: (a: string[]) => write("md.customAllergies", a),
  /** Explicit translation target; null means "follow the interface language". */
  getTarget: () => read<string | null>("md.target", null),
  setTarget: (l: string) => write("md.target", l),
};

export const history = {
  list: () => {
    const list = read<HistoryEntry[]>("md.history", []);
    return Array.isArray(list) ? list.filter((h) => h && h.result && Array.isArray(h.result.sections)) : [];
  },
  add: (result: MenuResult) => {
    // crypto.randomUUID only exists in secure contexts (HTTPS/localhost), not on http://<LAN-IP> from a phone
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const entry: HistoryEntry = { id, date: Date.now(), result };
    const next = [entry, ...history.list()].slice(0, 6);
    while (next.length > 1 && JSON.stringify(next).length > MAX_HISTORY_CHARS) next.pop();
    write("md.history", next);
    return entry;
  },
  clear: () => write("md.history", []),
};
