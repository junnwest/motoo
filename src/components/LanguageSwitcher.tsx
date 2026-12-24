"use client";

import { useLocale, useTranslations } from "next-intl";
import { setLocale } from "@/app/actions/locale";

/**
 * Switches between Korean and English. With two languages this is one button
 * naming the *other* one, in that language, so someone who can't read the
 * current page can still find it.
 */
export function LanguageSwitcher({
  className = "",
  role,
}: {
  className?: string;
  role?: "menuitem";
}) {
  const other = useLocale() === "ko" ? "en" : "ko";
  const t = useTranslations("language");

  return (
    <form action={setLocale.bind(null, other)}>
      <button type="submit" role={role} lang={other} className={className}>
        {t(other)}
      </button>
    </form>
  );
}
