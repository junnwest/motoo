/**
 * Two locales, one set of URLs (owner decision, 2026-12-24 — supersedes the
 * Korean-only one of 2026-08-07).
 *
 * Korean is the source language: `messages/ko.json` is written first and
 * `messages/en.json` mirrors it key for key (enforced by test/i18n.test.ts).
 */
export const locales = ["ko", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "ko";

/** Written by the language switcher only, so it always means a real choice. */
export const LOCALE_COOKIE = "motoo_locale";

export function isLocale(v: unknown): v is Locale {
  return (locales as readonly unknown[]).includes(v);
}

/**
 * Which language a request gets.
 *
 * An explicit choice always wins. Otherwise a browser that lists Korean
 * *anywhere* gets Korean, not only when it lists it first: plenty of Koreans
 * run an English OS and send `en-US,en,ko`, and they are not the visitors the
 * English version is for.
 *
 * No header (or a bare `*`) means a crawler or link-preview bot rather than a
 * person. Those get Korean, so search results and KakaoTalk cards stay Korean.
 */
export function negotiateLocale(
  chosen: string | null | undefined,
  acceptLanguage: string | null | undefined,
): Locale {
  if (isLocale(chosen)) return chosen;

  const tags = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { tag: tag.trim(), q: q ? Number(q.slice(2)) : 1 };
    })
    .filter(({ tag, q }) => tag && tag !== "*" && q > 0);

  if (tags.length === 0) return defaultLocale;
  return tags.some(({ tag }) => tag === "ko" || tag.startsWith("ko-"))
    ? "ko"
    : "en";
}
