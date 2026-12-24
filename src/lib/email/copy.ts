import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/config";
import en from "../../../messages/en.json";
import ko from "../../../messages/ko.json";

/**
 * Email copy for a given language. Takes the locale as an argument rather than
 * reading the request, so the libs that send mail stay callable outside one
 * (the test suite does exactly that).
 */
export function emailCopy(locale: Locale) {
  return createTranslator({
    locale,
    messages: locale === "en" ? (en as typeof ko) : ko,
    namespace: "emails",
  });
}
