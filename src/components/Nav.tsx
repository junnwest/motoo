import Link from "next/link";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { BrandLogo } from "./BrandLogo";
import { SignupButton } from "./SignupButton";
import { PRELAUNCH } from "@/lib/prelaunch";
import { UserMenu, type MenuItem } from "./UserMenu";
import { NotificationBell } from "./NotificationBell";
import { StudioPill } from "./StudioPill";
import { Mochi } from "./Mochi";
import { SearchBox } from "./SearchBox";
import { IconSearch } from "./ui/Icons";
import { getUnreadCount } from "@/lib/notify";
import { getAvatarUrl, getSession } from "@/lib/session";

/**
 * Top navigation (DECISIONS 2026-07-30 restructure).
 *
 * On the consumer host, signed in: brand · [랭킹 icon] [알림 icon] [스튜디오
 * pill] [avatar]. Ranking and notifications are plain icon-links straight to
 * their dedicated pages — no dropdown preview, unlike the avatar. The Studio
 * pill is **always shown**, creator or not: clicking it either opens the
 * console (a creator) or starts the become-a-creator flow (a fan) — the same
 * routing `/api/become-creator` already did, just promoted from a dropdown
 * link to persistent chrome (mirrors YouTube's own Studio button).
 *
 * The avatar dropdown is now identity-only: Profile, Settings, and My channel
 * (creators only) + logout. 홈/둘러보기 moved into the Sidebar (see
 * ConsumerShell); 내 모찌 moved into Profile.
 *
 * Host-aware: the Studio host keeps its own console-context dropdown
 * (설정/공개 프로필/둘러보기) and none of the consumer-only ranking/notification
 * chrome — but mirrors the consumer nav's pill-button pattern with its own
 * "motoo" pill (same position/style as the consumer Studio pill, just
 * pointing the other way) so there's always a one-click way back to the
 * consumer app (DECISIONS 2026-08-01).
 */
export async function Nav() {
  const t = await getTranslations("nav");
  const tc = await getTranslations("common");
  const tmp = await getTranslations("myProfile");
  const ts = await getTranslations("settings");
  const tcd = await getTranslations("creatorDashboard");

  const session = await getSession();
  const authed = !!session?.user;
  const handle = session?.user?.creator ?? null;
  const name = session?.user?.nickname ?? session?.user?.name ?? "";
  const initial = name.trim().charAt(0).toUpperCase() || "@";

  const host = (await headers()).get("host") ?? "";
  const onStudioHost = host.startsWith("studio.");

  // Pre-launch, a signed-in non-admin can reach only onboarding and the legal
  // pages — so search, the bell and the Studio pill would all be controls that
  // bounce the user back to `/`. Chrome that leads nowhere is worse than no
  // chrome: it reads as a broken product rather than an unlaunched one.
  const prelaunchLocked = PRELAUNCH && session?.user?.role !== "admin";
  const showConsumerChrome = authed && !onStudioHost && !prelaunchLocked;
  // Both are per-account reads the JWT can't carry: the unread count changes
  // constantly, and the avatar is a data URL far past the cookie size limit.
  const [unreadCount, avatarUrl] = await Promise.all([
    showConsumerChrome ? getUnreadCount(session!.user!.id!) : 0,
    authed && session?.user?.id ? getAvatarUrl(session.user.id) : null,
  ]);

  // Studio-host dropdown stays as it was; the consumer dropdown is now
  // identity-only (Profile/Settings/My channel) — everything else moved out
  // to the Sidebar or the Studio pill.
  const items: MenuItem[] = prelaunchLocked
    ? [] // every consumer destination is gated; the dropdown keeps only logout
    : onStudioHost
    ? [
        { label: tcd("settings.title"), href: "/settings" },
        ...(handle ? [{ label: tcd("viewPublic"), href: `/s/${handle}` }] : []),
        { label: t("explore"), href: "/explore" },
      ]
    : [
        { label: tmp("title"), href: "/profile" },
        { label: ts("title"), href: "/settings" },
        ...(handle ? [{ label: tcd("viewPublic"), href: `/s/${handle}` }] : []),
      ];

  return (
    <header className="sticky top-0 z-40 bg-cream/90 backdrop-blur">
      <nav className="flex h-16 w-full items-center justify-between px-5 sm:px-8">
        {/* Signed in on the consumer app, the brand goes to the app home;
            everywhere else it goes to "/" (marketing landing / Studio root). */}
        <BrandLogo
          href={authed && !onStudioHost ? "/home" : "/"}
          studio={onStudioHost}
        />

        {/* Search sits between the brand and the actions, where every product
            that has one puts it. Consumer host only: the Studio is a console
            over one creator's own data, and a box that searched the public
            catalogue from inside it would be answering a different question
            than the one the page is about. Hidden below `sm`, where the mobile
            tab bar carries the entry instead.

            Widened 2026-08-20 to line up with the shell's main box below it
            rather than sitting in a fixed 360px well. The Sidebar reserves
            224px+gap at `lg`, but this box already sits after the brand
            logo (~96px) in nav's own flow, so `lg:ml-32` (224 − 96) is what
            actually lands its left edge on main's — measured against a real
            render, not assumed from the shell's own numbers. `xl:mr-[272px]`
            mirrors the RightRail at `xl`; there's no equivalent logo-width
            correction on the right because the actions cluster's width
            varies by auth state, so that edge is close but not exact. No
            `max-w` any more — `flex-1` fills whatever's left. */}
        {showConsumerChrome && (
          <div className="mx-4 hidden flex-1 sm:block lg:ml-32 xl:mr-[272px]">
            <SearchBox compact />
          </div>
        )}

        {authed ? (
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {showConsumerChrome && (
              <>
                {/* Below `sm` the box above is hidden and the mobile tab bar
                    has no room for a fifth entry, so search would be reachable
                    from nowhere on a phone. An icon-link to the page, which
                    carries its own input, closes that. */}
                <Link
                  href="/search"
                  aria-label={t("search")}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-cream-warm hover:text-coral-deep sm:hidden"
                >
                  <IconSearch width={18} height={18} aria-hidden />
                </Link>
                {/* The trophy linked to /ranking, which was deleted 2026-08-10:
                    it rendered the same getMyRankings rows /home already shows,
                    linking to the same creator pages. Rank now lives where it
                    is actionable — the /home balance card and the /profile
                    holding — so the nav slot goes back rather than pointing at
                    a duplicate. See DECISIONS 2026-08-10. */}
                <NotificationBell
                  unreadCount={unreadCount}
                  label={t("notifications")}
                />
                <StudioPill
                  studioHandle={handle}
                  label={t("studio")}
                  gate={{
                    title: t("studioGate.title"),
                    body: t("studioGate.body"),
                    confirm: t("studioGate.confirm"),
                    cancel: t("studioGate.cancel"),
                    close: tc("close"),
                  }}
                />
              </>
            )}
            {onStudioHost && (
              <Link
                href="/home"
                className="flex items-center gap-2 rounded-full border border-line-3 bg-white px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:border-coral hover:text-coral-deep"
              >
                <Mochi width={16} height={13} className="text-coral-deep" />
                {t("backToMotoo")}
              </Link>
            )}
            <UserMenu
              name={name}
              initial={initial}
              avatarUrl={avatarUrl}
              subtitle={handle ? `@${handle}` : undefined}
              creatorLabel={handle ? tc("creatorRegistered") : undefined}
              items={items}
              logoutLabel={t("logout")}
            />
          </div>
        ) : (
          <div className="flex items-center gap-3 sm:gap-4">
            <LanguageSwitcher className="text-sm font-semibold text-body hover:text-coral-deep" />
            <Link
              href="/login"
              className="text-base font-semibold text-ink hover:text-coral-deep"
            >
              {tc("login")}
            </Link>
            {/* No signup door while invite-only: the fan route redirects home
                and the creator route is refused without an invite, so the
                button would open a role chooser leading nowhere. Signup is
                reached only by opening /join/<token>. */}
            {PRELAUNCH ? null : (
              <SignupButton label={tc("signup")} variant="primary" size="md" />
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
