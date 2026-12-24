/**
 * The two catalogs must stay interchangeable, and the language rule must hold.
 * No database needed.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createTranslator } from "next-intl";
import { negotiateLocale } from "@/i18n/config";
import ko from "../messages/ko.json";
import en from "../messages/en.json";

function flatten(o: unknown, prefix = ""): [string, unknown][] {
  if (o === null || typeof o !== "object") return [[prefix, o]];
  return Object.entries(o).flatMap(([k, v]) =>
    flatten(v, prefix ? `${prefix}.${k}` : k),
  );
}

/** Argument names and rich-text tags a message depends on. */
function slots(s: string): string[] {
  const args = [...s.matchAll(/\{(\w+)(?=[,}])/g)].map((m) => `{${m[1]}}`);
  const tags = [...s.matchAll(/<(\w+)>/g)].map((m) => `<${m[1]}>`);
  return [...new Set([...args, ...tags])].sort();
}

const koFlat = new Map(flatten(ko));
const enFlat = new Map(flatten(en));

describe("message catalogs", () => {
  it("have exactly the same keys", () => {
    assert.deepEqual([...enFlat.keys()].sort(), [...koFlat.keys()].sort());
  });

  it("use the same arguments and tags", () => {
    for (const [key, value] of koFlat) {
      if (typeof value !== "string") continue;
      assert.deepEqual(slots(String(enFlat.get(key))), slots(value), key);
    }
  });

  it("parse as valid ICU messages", () => {
    for (const [locale, messages] of [["ko", ko], ["en", en]] as const) {
      const t = createTranslator({
        locale,
        messages: messages as unknown as Record<string, string>,
        onError: (e) => {
          throw e;
        },
      });
      for (const [key, value] of flatten(messages)) {
        if (typeof value !== "string") continue;
        const values = Object.fromEntries(
          slots(value).map((s) => {
            const name = s.slice(1, -1);
            return s[0] === "{" ? [name, 2] : [name, (c: string) => c];
          }),
        );
        t.markup(key as never, values as never);
      }
    }
  });
});

describe("negotiateLocale", () => {
  const cases: [string | null, string | null, "ko" | "en"][] = [
    [null, "ko-KR,ko;q=0.9,en-US;q=0.8", "ko"],
    [null, "en-US,en;q=0.9", "en"],
    [null, "ja,en;q=0.5", "en"],
    // A Korean speaker on an English OS.
    [null, "en-US,en;q=0.9,ko;q=0.8", "ko"],
    [null, "en,ko;q=0", "en"],
    // Konkani, not Korean.
    [null, "kok-IN", "en"],
    // Crawlers and link-preview bots.
    [null, null, "ko"],
    [null, "*", "ko"],
    // An explicit choice beats the browser.
    ["en", "ko-KR", "en"],
    ["ko", "en-US", "ko"],
    ["fr", "en-US", "en"],
  ];
  for (const [chosen, header, want] of cases) {
    it(`${chosen ?? "no choice"} + ${header ?? "no header"} → ${want}`, () => {
      assert.equal(negotiateLocale(chosen, header), want);
    });
  }
});
