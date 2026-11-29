export const ERROR_CODES = [
  "bad_request",
  "invalid_image",
  "not_image",
  "read_failed",
  "refusal",
  "too_long",
  "unparseable",
  "not_menu",
  "auth",
  "rate_limit",
  "image_rejected",
  "unavailable",
  "unknown",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const isErrorCode = (v: unknown): v is ErrorCode => (ERROR_CODES as readonly unknown[]).includes(v);
