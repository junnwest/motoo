import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { LOCALE_COOKIE, isLocale, negotiateLocale } from "./config";

/**
 * next-intl without i18n routing: URLs stay clean (/explore, /s/[handle]) as
 * the product doc specifies, and the language comes from the request — see
 * `negotiateLocale`.
 *
 * `locale` is set only when a caller asks for one by name, e.g.
 * `getTranslations({ locale: "ko", … })` for text stored for someone else.
 */
export default getRequestConfig(async ({ locale: explicit }) => {
  const locale = isLocale(explicit)
    ? explicit
    : negotiateLocale(
        (await cookies()).get(LOCALE_COOKIE)?.value,
        (await headers()).get("accept-language"),
      );
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
