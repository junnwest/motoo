import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { IconAward, IconTag, IconTrend, IconSend } from "@/components/ui/Icons";
import { ButtonLink } from "@/components/ui/Button";
import { FoundingBadge } from "@/components/FoundingBadge";
import { MarketingNudge } from "@/components/MarketingNudge";
import { supportMailto } from "@/lib/support";
import { HeroMochis } from "@/components/HeroMochis";
import { FlowSteps } from "@/components/FlowSteps";
import { Reveal } from "@/components/ui/Reveal";

/**
 * The public face of motoo while `PRELAUNCH=1`.
 *
 * Everything else is private (see `src/proxy.ts`), so this is the only page a
 * stranger can reach besides the legal pages and the login/invite doors. It
 * says three things and nothing more: what motoo is, that it is not open yet,
 * and that invited creators start from their link.
 *
 * There is deliberately **no signup CTA and no invite-code field**. Signup is
 * reached only by opening `/join/<token>`, so a form here would be a door with
 * no key behind it — and a code box invites guessing at something that is
 * supposed to be unguessable.
 *
 * The launch landing is untouched in `page.tsx`; flipping the env var brings it
 * back.
 */
export async function PrelaunchLanding({
  signedIn,
}: {
  /**
   * Present when someone is signed in. During pre-launch a signed-in non-admin
   * cannot reach the app at all, so `/` is where they land — and landing on a
   * page that says "only invited creators can sign up" after being invited and
   * signing up would read as a failure. They get a confirmation instead.
   */
  signedIn?: {
    creatorHandle: string | null;
    founding: boolean;
    owedMarketingNudge?: boolean;
  } | null;
} = {}) {
  const t = await getTranslations("prelaunch");

  // The way in for a creator we haven't reached yet. The page refuses signup
  // without an invite link, so without this a creator who wants in had no way
  // to say so (the contact copy existed in ko.json and was never rendered).
  // Same address as the footer's 고객센터 — one source, src/lib/support.ts.
  const mailto = supportMailto();
  const contactHref = mailto
    ? `${mailto}?subject=${encodeURIComponent(t("contactSubject"))}`
    : null;

  const perks = [
    { Icon: IconAward, title: t("perk1Title"), body: t("perk1Body") },
    { Icon: IconTag, title: t("perk2Title"), body: t("perk2Body") },
    { Icon: IconTrend, title: t("perk3Title"), body: t("perk3Body") },
    { Icon: IconSend, title: t("perk4Title"), body: t("perk4Body") },
  ];

  return (
    <>
      <Nav />
      <main id="main">
        {/* `isolate` so the mochi layer's -z-10 sits behind this section's
            content without falling behind the page. The glow is a radial fade
            with no edge — the old hero band was dropped (DECISIONS 2026-08-28)
            for the hard seam it made under the nav, which this can't. */}
        <section className="relative isolate px-6 pb-16 pt-20 sm:px-14 sm:pb-20 sm:pt-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_60%_55%_at_50%_30%,var(--color-coral-chip),transparent_70%)]"
          />
          <HeroMochis />
          <div className="mx-auto max-w-[960px] text-center">
            {/* Status pill only when signed in, where it says something new
                (설정 완료 / 설정 미완료). Signed out it repeated the paragraph
                under the headline. */}
            {signedIn ? (
            <div className="enter mb-7 inline-flex items-center gap-2 rounded-full border border-line-3 bg-card px-3.5 py-1.5">
              {/* A live dot: it pulses, because "not open yet" is a state that
                  is changing, not a closed door. */}
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coral opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-coral" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-coral-deep">
                {signedIn.creatorHandle
                  ? t("doneEyebrow")
                  : signedIn.founding
                    ? t("resumeEyebrow")
                    : t("doneEyebrow")}
              </span>
            </div>
            ) : null}

            {signedIn ? (
              <>
                <h1 className="enter enter-1 break-keep text-balance text-[clamp(2.375rem,5.6vw,5rem)] font-extrabold leading-[1.08] tracking-[-0.045em]">
                  {signedIn.creatorHandle
                    ? t("doneTitle")
                    : signedIn.founding
                      ? t("resumeTitle")
                      : t("waitTitle")}
                </h1>
                <p className="enter enter-2 mx-auto mt-6 max-w-[540px] break-keep text-lg leading-relaxed text-body">
                  {signedIn.creatorHandle
                    ? t("doneBody")
                    : signedIn.founding
                      ? t("resumeBody")
                      : t("waitBody")}
                </p>

                {signedIn.creatorHandle ? (
                  <div className="enter enter-3 mx-auto mt-8 flex max-w-[420px] flex-col items-center gap-3 border border-line-2 bg-card px-8 py-6 shadow-card">
                    <span className="text-2xs font-semibold uppercase tracking-[0.08em] text-muted">
                      {t("doneHandle")}
                    </span>
                    <span className="text-2xl font-extrabold tracking-[-0.02em]">
                      @{signedIn.creatorHandle}
                    </span>
                    {signedIn.founding ? (
                      <FoundingBadge label={t("foundingBadge")} />
                    ) : null}

                    {/* The reserved handle is one of the four things we
                        promised, so it cannot be a value you are shown and
                        cannot change — a typo in it would otherwise be
                        permanent until launch. Both settings surfaces are
                        reachable during pre-launch for exactly this reason
                        (src/lib/prelaunch.ts): the handle and creator profile
                        live in the Studio's settings, the account fields in
                        /settings. */}
                    <div className="mt-5 grid w-full grid-cols-1 gap-px overflow-hidden border border-line-2 bg-line sm:grid-cols-2">
                      <Link
                        href="/studio/settings"
                        className="group bg-card px-4 py-3 text-left transition hover:bg-coral-chip"
                      >
                        <span className="block text-sm font-bold text-ink group-hover:text-coral-deep">
                          {t("editStudio")}
                        </span>
                        <span className="mt-0.5 block break-keep text-2xs text-muted">
                          {t("editStudioHint")}
                        </span>
                      </Link>
                      <Link
                        href="/settings"
                        className="group bg-card px-4 py-3 text-left transition hover:bg-coral-chip"
                      >
                        <span className="block text-sm font-bold text-ink group-hover:text-coral-deep">
                          {t("editAccount")}
                        </span>
                        <span className="mt-0.5 block break-keep text-2xs text-muted">
                          {t("editAccountHint")}
                        </span>
                      </Link>
                    </div>
                  </div>
                ) : signedIn.founding ? (
                  /* Invited, account made, Studio not set up yet — the one
                     thing they are still allowed to do. Distinct from the plain
                     "wait for launch" state below: telling someone with unfinished
                     setup to sit tight, directly above a button asking them to
                     finish it, is a contradiction they have to resolve themselves. */
                  <div className="enter enter-3 mt-8">
                    <ButtonLink
                      href="/creator/onboarding"
                      variant="primary"
                      size="lg"
                    >
                      {t("doneSetupCta")}
                    </ButtonLink>
                  </div>
                ) : null}

                {signedIn.owedMarketingNudge ? (
                  <MarketingNudge
                    t={{
                      title: t("nudgeTitle"),
                      body: t("nudgeBody"),
                      note: t("nudgeNote"),
                      accept: t("nudgeAccept"),
                      decline: t("nudgeDecline"),
                      thanks: t("nudgeThanks"),
                    }}
                  />
                ) : null}

                {/* A native form POST, not a Link. `/api/logout` exports POST
                    only — a GET never matches it, so the page re-renders with
                    the session intact, which is exactly what "logout does
                    nothing" looks like. The POST is also what bumps
                    `Backer.tokenVersion`; clearing the cookie alone is undone by
                    any in-flight request still carrying the old one, since
                    Auth.js re-issues it on every authenticated request. See
                    DECISIONS 2026-08-02 and UserMenu, which does the same. */}
                <form action="/api/logout" method="post" className="mt-8">
                  <button
                    type="submit"
                    className="text-sm font-semibold text-coral-deep hover:underline"
                  >
                    {t("logout")}
                  </button>
                </form>
              </>
            ) : (
              <>
                <h1 className="enter enter-1 break-keep text-balance text-[clamp(2.375rem,5.6vw,5rem)] font-extrabold leading-[1.08] tracking-[-0.045em]">
                  {t("title")}
                </h1>
                <p className="enter enter-2 mx-auto mt-6 max-w-[540px] break-keep text-lg leading-relaxed text-body">
                  {t("body")}
                </p>

                {/* What an invited creator actually needs to know, so it reads
                    at body size in full ink — it used to be the smallest,
                    greyest text on the page. 로그인 is a real button: it is the
                    one action anyone here can take right now. */}
                <p className="enter enter-3 mx-auto mt-10 max-w-[540px] break-keep text-base font-semibold text-ink">
                  {t("haveInvite")}
                </p>
                <div className="enter enter-4 mt-5 flex items-center justify-center gap-3">
                  <span className="text-sm text-body">{t("loginPrompt")}</span>
                  <ButtonLink href="/login" variant="secondary" size="md">
                    {t("loginCta")}
                  </ButtonLink>
                </div>
              </>
            )}
          </div>
        </section>

        {/* What motoo is — a stranger landing here has no other page to learn
            from. The paragraph says it; the three steps show the order, which
            is the part people get wrong (the mochi comes after the donation,
            as a bonus — it is never sold). */}
        <section className="mx-auto max-w-[960px] px-6 pb-20 sm:px-14 sm:pb-24">
          <div className="border-t border-line pt-14 text-center">
            <h2 className="break-keep text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
              {t("what")}
            </h2>
            <p className="mx-auto mt-3 max-w-[560px] break-keep text-base leading-relaxed text-body">
              {t("whatBody")}
            </p>
            <div className="mt-12">
              <FlowSteps
                steps={[
                  { title: t("flow1Title"), body: t("flow1Body") },
                  { title: t("flow2Title"), body: t("flow2Body") },
                  { title: t("flow3Title"), body: t("flow3Body") },
                ]}
              />
            </div>
          </div>
        </section>

        {/* What an invited creator gets. Each of these is a promise we have to
            keep at launch — see DECISIONS 2026-08-28 (pre-launch). */}
        <section className="mx-auto max-w-[1200px] px-6 pb-20 sm:px-14 sm:pb-24">
          <h2 className="mb-8 break-keep text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
            {t("perksTitle")}
          </h2>
          <Reveal className="grid grid-cols-1 gap-px overflow-hidden border border-line-2 bg-line sm:grid-cols-2 lg:grid-cols-4">
            {perks.map(({ Icon, title, body }) => (
              <div key={title} className="group bg-card p-7 transition-colors duration-[var(--duration-settle)] hover:bg-coral-chip/40">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-coral-chip text-coral-deep transition-colors duration-[var(--duration-settle)] group-hover:bg-coral group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 break-keep text-lg font-bold">{title}</h3>
                <p className="mt-2 break-keep text-base leading-relaxed text-body">
                  {body}
                </p>
              </div>
            ))}
          </Reveal>
        </section>
        {!signedIn && contactHref ? (
          <section className="bg-cream-warm px-6 py-16 sm:px-14 sm:py-20">
            <div className="mx-auto flex max-w-[1200px] flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="break-keep text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
                  {t("contactTitle")}
                </h2>
                <p className="mt-2 break-keep text-base leading-relaxed text-body">
                  {t("contactBody")}
                </p>
              </div>
              <ButtonLink href={contactHref} variant="primary" size="lg" className="flex-none">
                {t("contactCta")}
              </ButtonLink>
            </div>
          </section>
        ) : null}
      </main>
      <Footer />
    </>
  );
}
