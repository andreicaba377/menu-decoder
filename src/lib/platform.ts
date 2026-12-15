import type { AllergenId, MenuResult } from "./schema";
import { isErrorCode, type ErrorCode } from "./errors";

/**
 * Where the app runs and how it talks to the outside world.
 * The web build (Next.js) uses the defaults below: the /api/decode route and localStorage.
 * The Anna build (anna/) swaps them for anna.llm / anna.storage before rendering.
 */

export type DecodeArgs = {
  image: string; // data: URL (JPEG)
  language: string;
  allergies: AllergenId[];
  customAllergies: string[];
  signal: AbortSignal;
};

/** Thrown by a decoder; the UI shows t.errors[code]. */
export class DecodeFailure extends Error {
  constructor(public code: ErrorCode) {
    super(code);
  }
}

/** Synchronous key-value store (the Anna build preloads its async storage into memory). */
export type KeyValueStore = {
  get(key: string): string | null;
  set(key: string, value: string): void;
};

const localStorageKv: KeyValueStore = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage full or blocked — non-essential */
    }
  },
};

async function decodeViaApi({ image, language, allergies, customAllergies, signal }: DecodeArgs): Promise<MenuResult> {
  let res: Response;
  try {
    res = await fetch("/api/decode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image, language, allergies, customAllergies }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new DecodeFailure("unavailable");
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new DecodeFailure(isErrorCode(json.error) ? json.error : "unknown");
  return json.result as MenuResult;
}

export type Platform = {
  /** True inside the Anna dashboard iframe: no site navigation, no history entries. */
  embedded: boolean;
  decode: (args: DecodeArgs) => Promise<MenuResult>;
  kv: KeyValueStore;
  /**
   * Native camera (Anna mobile shell). Returns a data: URL, null if the user cancelled,
   * or throws "unsupported" to fall back to the browser's file/camera picker.
   */
  captureCamera: (() => Promise<string | null>) | null;
  /**
   * Typical Anna Energy one photo scan costs, shown before the user starts one (Anna requires an
   * upfront estimate for every action that consumes Energy). Null where scans aren't billed in Energy.
   */
  aiCostEstimate: number | null;
};

export const platform: Platform = {
  embedded: false,
  decode: decodeViaApi,
  kv: localStorageKv,
  captureCamera: null,
  aiCostEstimate: null,
};

/** Called once by the Anna entry point before the first render. */
export function configurePlatform(overrides: Partial<Platform>) {
  Object.assign(platform, overrides);
}
