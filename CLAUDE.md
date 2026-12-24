# CLAUDE.md — start here

**motoo** is a Korean creator-support **mochi-marketplace**: each creator issues their own
mochi, users donate directly to a creator (100% passthrough, motoo takes 0%) and earn
mochi afterward as a bonus, then spend it in that creator's marketplace — **mochi is
never sold** (2026-08-09, "the donation pivot"; see DECISIONS). (The original Trust Report
thesis was removed from the website for 1.0.0 and its schema was **dropped entirely** on
2026-08-06 once the owner confirmed the retirement is permanent — `Tier`, `Backing`,
`Perk`, `PerkDelivery`, `TrustReport`, `FoundingMembership` and their enums are gone.
`Update` survives and is what creator posts will be built on. See DECISIONS 2026-08-01.)

**Accounts are additive:** everyone is a **user (fan)**; a **creator** is just a user who
*also owns a Studio* (a `Streamer`). No separate account type, no mode toggle — creator
status = `session.user.creator` (their Studio handle, or null), surfaced to the user as a
**`크리에이터 등록 완료`** badge (`CreatorBadge`) in the avatar dropdown and on `/profile`. `/` is the signed-in routing
fork and the only place it lives: a **fan lands on `/home`** (a single column: mochi status
with rank, per `src/lib/ranking.ts` → affordable items → pending orders → news), a
**creator lands in the Studio** (`/studio`, forwarded to the subdomain). `/home` stays
reachable for creators — it's a default landing, not a mode. `/` is the logged-out marketing
landing and `/explore` stays the browse page. Signup forks the same way: **`/api/fan-signup`**
(후원자) clears the creator intent, **`/api/become-creator`** (크리에이터) sets it — every
role CTA must go through one of them, never straight to `/signup`, or a stale 7-day
`creatorIntent` cookie appends creator onboarding to a fan signup.
Every signed-in consumer page gets `ConsumerShell`'s two persistent
rails: a left **Sidebar** (홈/둘러보기 + the following list — Follow only, never merged with
`MochiHolding`) and a right **RightRail** (discovery suggestions, live supporter counts,
instant follow). Both are collapsible with state persisted across navigation
(`src/lib/usePersistedCollapse.ts`). A **Studio pill** in the nav (always visible) links a
creator straight to `/studio`; a fan gets a modal explaining they aren't registered as a
creator yet, with enrolling as the deliberate next step (never a silent jump into creator
setup) — mirrored on the Studio host by a **motoo pill** that routes back to the consumer app. A creator's own supporters get a live
leaderboard by lifetime mochi earned (`getSupporterLeaderboard`, `src/lib/ranking.ts`) on
their `/s/[handle]` page; donating is its own focused page, `/s/[handle]/donate` (`/buy`
301s here). A bell
icon surfaces `/notifications` (order/item/price events, best-effort via `src/lib/notify.ts`,
never inside `mochi.ts`'s transactions). `/profile` (identity + holdings + history) and
`/settings` (profile picture / nickname / handle / password) round out the avatar dropdown.
`/s/[handle]` is the one ConsumerShell page that **fills its column and boxes each section**
rather than using the shared 900px cap (DECISIONS 2026-08-01). New users go through
`/onboarding` (nickname, unique `@handle`, 본인인증, terms), enforced by `src/proxy.ts` (the
edge middleware).

**Two domains, one codebase:** `themotoo.com` = consumer app; **`studio.themotoo.com`** =
creator console (the `/studio` route group, served at the subdomain root). The split is
host-based routing in `src/proxy.ts`; the session cookie is shared across `.themotoo.com`
(`AUTH_COOKIE_DOMAIN`, prod only) so one login works on both. Auth/onboarding/become-creator
all live on the apex. **Adding a Studio route?** Add its path to the `isStudioPage` allowlist
in `src/proxy.ts` or it'll bounce to the apex. Consumer paths on the studio host 307 to
`PROD_CANONICAL_APEX` (**www**, not the bare apex — that would add a second redirect).
**In dev they're served inline instead**, and must stay that way: the dev apex is bare
`localhost:PORT`, which is Next's own dev binding, so a redirect there gets flattened to a
relative `Location` and loops. Dev: `studio.localhost:PORT`. See DECISIONS 2026-07-24 and
2026-08-03.

## Read these first (resume point)
- **[docs/PROGRESS.md](docs/PROGRESS.md)** — **start here, read all of it.** ~29KB: open items,
  current focus, and what's blocked. Nothing historical.
- **[docs/DECISIONS.md](docs/DECISIONS.md)** — why things are the way they are. **Read the index at the top,
  then grep the one entry you need** — the file is ~170KB and reading it whole wastes a
  quarter of the context window.
- **[docs/CHANGELOG.md](docs/CHANGELOG.md)** — what shipped, newest first. **Not a resume point**; open it
  only to answer a specific "when/how did X land?".
- **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** — Vercel + Supabase (Seoul) runbook + state.
- [motoo-product-description.md](motoo-product-description.md) — original spec · [design-handoff/](design-handoff/) — visual system.

## Hard constraints
- **Not a financial product.** No investment/return vocabulary in user-facing copy (spec §2).
  Run `pnpm check:vocab` after touching copy. Mochi = prepaid marketplace credit:
  non-transferable, no resale. **Refunds are narrow but real** — 7-day 청약철회 on a wholly
  unused purchase, plus the 법령 carve-out (a minor's payment). No refund path once any mochi
  from a purchase has been spent — the 60% unused-balance rule was dropped 2026-08-09; it was
  never a statutory floor, just a 신유형 상품권 표준약관 convention, and the owner chose the
  narrowest defensible surface instead.
  **`/refund` is the single source of truth; any copy touching refunds must agree with it**
  — the buy-flow disclosure contradicted it for one commit and that was the actual bug.
  The positions are the owner's, not counsel's: sign-off gates `PAYMENT_PROVIDER` leaving
  `mock`. See DECISIONS 2026-08-09 (drops the 60% rule) and 2026-08-06 (supersedes the flat
  no-refund line of 2026-08-01). Mochi itself stopped being sold the same day (2026-08-09,
  "the donation pivot") — it's now a bonus on a direct donation, not a purchase; see below
  and DECISIONS.
- **Money logic is tested.** Run `pnpm test` (node:test via tsx, needs `pnpm db:up`) after
  touching `src/lib/mochi.ts` — **125 tests** covering the donate/redeem/cancel invariants, the
  per-donation ceilings, the concurrency guards (no oversell, no negative balance, no double
  refund when a buyer and creator cancel at once), refund eligibility, blocking, and the
  fulfilment promise.
- **`donateMochi` gates on four things**, all enforced there rather than only in the UI, so a
  page that was already open cannot walk past them: completed 본인인증; a **confirmed email**
  (2026-08-18 — reachability, not identity: `/refund` is an obligation and a refund notice to an
  address nobody owns is a promise the product can't keep); guardian consent if 본인인증 says
  minor; and neither creator-suspension nor a creator→fan block. `redeemItem` deliberately
  checks **none** of the money-in gates — spending mochi you already hold is not new money, and
  blocking it would strand a balance somebody paid for.
- **Every donation is a row.** `Donation` is written inside `donateMochi`'s transaction
  (2026-08-18). Before that only running totals existed, which made `/refund`'s "within 7 days,
  if not one mochi from that donation has been spent" literally uncomputable. Eligibility is a
  rule about totals, not units — see `src/lib/refunds.ts`, and DECISIONS 2026-08-18.
- **`pnpm lint` exits 0 and should stay that way.** It was non-zero for months; the errors
  were real (a cascading-render effect, a misplaced eslint-disable) and were fixed rather than
  suppressed. `design-handoff/` is ignored — it is reference material, not source.
- Money is **integer KRW**, never floats.
- **Korean and English, and no hardcoded strings** — all copy in `messages/ko.json` **and**
  `messages/en.json` (next-intl). Korean is the source; every key needs both, and
  `test/i18n.test.ts` fails if keys, arguments or tags drift. Same URLs for both: the language
  comes from the switcher's cookie, else `Accept-Language` (Korean listed anywhere → Korean,
  no header → Korean, otherwise English) — `negotiateLocale` in `src/i18n/config.ts`. Text
  *stored* for someone else (notifications) is pinned to Korean. See DECISIONS 2026-12-24.
  Fans are **팬 / 후원자** — **백커 is retired** and `pnpm check:vocab` now fails on it
  (its `RETIRED` list, separate from the regulatory `STRICT` one). Korean headings/titles in
  narrow cards want `break-keep`, or Hangul wraps mid-word.
- **Auth transitions must be real navigations, never soft ones.** Two separate bugs came from
  this. *Logout*: sessions are stateless JWTs and Auth.js re-issues the session cookie on
  *every* authenticated request, so clearing the cookie alone is undone by any request still
  carrying the old one — `Backer.tokenVersion` is the real gate (bumped by `/api/logout`,
  checked in the `jwt` callback), and logout is a **native form POST**. *Login/signup*: a
  server-action `redirectTo` lets Next resolve the destination without requesting it, so the
  middleware's onboarding gate never runs — both actions return `{ ok: true }` and the form
  does `window.location.assign("/")`. Don't reintroduce a server-action redirect for either.
  See DECISIONS 2026-08-02.
- **Uploaded images are data URLs in Postgres**, not files — there is no object storage.
  `src/lib/imageUpload.ts` owns the budgets; `ImagePicker` crops/re-encodes in the browser;
  `parseImageDataUrl` is the server gate (jpeg/png/webp only — never svg — and a hard byte
  cap). Keep budgets small: avatars inline into the nav on every page. Same treatment as
  `thumbnailKey`: anything malformed becomes null rather than an error.
- **No emoji in the UI, anywhere.** Every user-visible glyph is a line icon from
  `src/components/ui/Icons.tsx`. Emoji render in the OS emoji font, so they shift per
  platform and can't take brand color. Run `pnpm check:emoji` after touching copy or
  icons. (Typographic symbols — → ← ✓ ✕ — are fine; they're punctuation, not pictographs.)

## Run locally
```bash
pnpm install
pnpm db:up && pnpm db:push && pnpm db:seed   # Postgres via docker (host port 5433)
pnpm dev                                       # http://localhost:3000
```
Dev logins: fan `demo@motoo.dev` / `motoo` (holds mochi in 4 creators, so `/home` shows its
populated state); **creator `creator@motoo.dev` / `motoo`** (a user who owns `@creatorA`).
The fan lands on `/home`; the creator lands in the **Studio** (`/` is the fork — see the top of
this file). `pnpm db:seed` starts with
`deleteMany()` — it wipes every account, including ones you signed up with locally. If you
need a personal account that survives reseeds, add it to `prisma/seed.ts` the way
`orangeandmustard@gmail.com` is (Kenneth's). In dev, `src/lib/session.ts` falls back to the demo fan (`getCurrentBacker`) and demo
creator (`getCurrentCreator`) when nobody's signed in. New signups are forced through
`/onboarding` before the app; existing/seeded accounts are grandfathered.

`pnpm test` (money logic), `pnpm check:vocab` (banned copy), `pnpm check:emoji`, `pnpm lint`,
`pnpm check:a11y` (axe over 11 pages — needs `pnpm dev` running).

**Never run `pnpm db:seed` against production.** It was run there at some point and left 63
fake accounts and 10 fake creators in the live database — including `admin@motoo.dev`, whose
password is in this public repo. Cleaned up 2026-08-18 with `pnpm seed:audit` /
`pnpm seed:remove`; those two exist so it can be checked rather than assumed.
Google/Naver/Kakao OAuth are all live, in dev and in production (2026-09-04 — Kakao no longer
needs a 사업자등록/Biz-App wait; the 카카오계정(이메일) consent item was approved for this app as
configured, confirmed via a real production signup). **사업자등록 landed 2026-09-10**
(주식회사 모투 · 299-87-03781), so real 본인인증 and a real PG are unblocked — mocks still stand
in, and the agreed direction is 통합 본인인증 via PortOne storing **DI, not CI**. 통신판매업 신고
is a separate filing and still in progress. Users can see and manage which of the three are linked to their
account from `/settings` — `LinkedAccount` (2026-09-04), separate from and never consulted by
ordinary sign-in, which still resolves identity by email match alone, unchanged.

**`VERIFICATION_MOCK_PERSON=<anything>`** makes every mock 본인인증 return the *same person*,
so a second signup is refused as a duplicate (`Backer.verifiedDi` is unique). Unset, each
account is a different person — which is what the seed and ordinary dev work need. Without this
the one-person-one-account rule is untestable, exactly as the minor path was before its own
flag: the mock used to derive its identifier from `backerId`, so one human signing up twice
came back as two different people. **DI is stored, CI never is** — see DECISIONS 2026-09-10.

**`VERIFICATION_MOCK_MINOR=1`** makes the mock 본인확인기관 return a minor instead of an adult.
The money path blocks minors without recorded guardian consent, and the mock used to hardcode
`isAdult: true` — without this flag that gate is unreachable in dev and untestable.

## Deploy
**Live at [themotoo.com](https://themotoo.com)** — Vercel + Supabase Pro Postgres (Seoul,
project `nrfhwhefabahsfzuyxqu`); auto-deploys on push to `main`. Secrets (DB password,
`AUTH_SECRET`, connection strings) are **not in the repo** — they live in `.env` /
`.env.production.local` (both gitignored) and Vercel env vars. See docs/DEPLOYMENT.md for
the env-var list and the runbook.

## Stack
Next.js 16 (App Router) · TypeScript · Tailwind v4 · Prisma 6 + Postgres · next-intl ·
Auth.js v5 (credentials + Google/Naver/Kakao live; edge `auth.config.ts` +
Node `auth.ts` split, `src/proxy.ts` middleware) · `PaymentProvider`, `VerificationProvider`,
`EmailProvider` (mock | **resend**) and `Reporter` (console | **sentry**) abstractions — swap
via `PAYMENT_PROVIDER` / `VERIFICATION_PROVIDER` / `EMAIL_PROVIDER` / `REPORT_PROVIDER` ·
Vercel Analytics (no cookies, same-origin — which is why there is no consent banner).

**CSP is enforced**, with a per-request nonce generated in `src/proxy.ts` (2026-08-18). Adding
any third-party script means widening `script-src`/`connect-src` in `src/lib/csp.ts` **and**
re-opening the cookie-banner question. `CSP_MODE=report-only` is the rollback.
