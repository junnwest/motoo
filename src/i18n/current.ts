import { getLocale } from "next-intl/server";
import { defaultLocale, isLocale, type Locale } from "./config";

/** `getLocale()` narrowed to the locales this app actually has. */
export async function currentLocale(): Promise<Locale> {
  const locale = await getLocale();
  return isLocale(locale) ? locale : defaultLocale;
}
