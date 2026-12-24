import { getLocale, getTranslations } from "next-intl/server";
import { defaultLocale } from "@/i18n/config";

/**
 * Shown on translated policy pages. The Korean text is the one that was
 * written and will be reviewed; the translation is there to be understood.
 */
export async function TranslationNotice() {
  if ((await getLocale()) === defaultLocale) return null;
  const t = await getTranslations("legal");
  return (
    <p className="mt-5 border border-line-2 bg-panel px-4 py-3 text-sm leading-relaxed text-body">
      {t("translationNotice")}
    </p>
  );
}
