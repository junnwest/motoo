"use client";

import { useRef, useState, useTransition } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Mochi } from "@/components/Mochi";
import { Input } from "@/components/ui/Field";
import { InlineMessage } from "@/components/ui/InlineMessage";
import { IconHeart } from "@/components/ui/Icons";
import { formatKrw, formatCount } from "@/lib/format";
import {
  DONATION_PRESET_AMOUNTS_KRW,
  DONATION_RECOMMENDED_AMOUNT_KRW,
} from "@/lib/donation";
import { donateMochiAction } from "@/app/s/[handle]/marketplace-actions";
// Reads live in @/lib/follows; the mutation is the only server action, and it
// lives here so the reads can stay cached (stage 6, DECISIONS 2026-08-08).
import { toggleFollow } from "@/lib/follow-actions";
import { MOCHI_MAX_PURCHASE_KRW } from "@/lib/issuance";

type Issuance = {
  pricePerMochiKrw: number;
  goalQuantity: number;
  grantedQuantity: number;
  active: boolean;
};

/**
 * User-side donate module, imported into the creator profile page. A fan
 * donates KRW directly to a creator (100% of it reaches them — motoo takes
 * 0% cut); mochi is never sold, it's granted afterward as a bonus at the
 * creator's current rate (a soft goal, only ever raised — see
 * docs/DECISIONS.md, the donation-pivot entry).
 */
export function DonateMochi({
  handle,
  streamerId,
  creatorName,
  issuance,
  balance,
  loggedIn,
  following,
}: {
  handle: string;
  streamerId: string;
  creatorName: string;
  issuance: Issuance | null;
  balance: number;
  loggedIn: boolean;
  /** Already following this creator? Gates the post-donation follow nudge —
   * omit/false for a logged-out visitor, who can't follow yet anyway. */
  following?: boolean;
}) {
  const t = useTranslations("donate");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [amount, setAmount] = useState<number>(DONATION_RECOMMENDED_AMOUNT_KRW);
  const [customMode, setCustomMode] = useState(false);
  const [success, setSuccess] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // First donation is the moment "do you want to hear from them" is most
  // relevant — donating does NOT auto-follow (DECISIONS 2026-07-30: the two
  // stay independent), so this nudges instead.
  const [nowFollowing, setNowFollowing] = useState(!!following);
  const [followPending, startFollowTransition] = useTransition();

  function onFollowClick() {
    startFollowTransition(async () => {
      const res = await toggleFollow(streamerId, handle);
      if (res.ok) {
        setNowFollowing(res.following);
        router.refresh(); // syncs the header FollowButton's server-rendered prop
      }
    });
  }

  const open = issuance !== null && issuance.active;

  const price = issuance?.pricePerMochiKrw ?? 0;
  const belowMin = price > 0 && amount < price;
  const bonusPreview = price > 0 ? Math.floor(amount / price) : 0;
  // The most this fan may donate in one go. Mirrors `validatePurchase` on the
  // server, which is what actually enforces it; this only keeps the UI from
  // offering an amount that would bounce.
  const atMax = amount >= MOCHI_MAX_PURCHASE_KRW;
  const percent =
    issuance && issuance.goalQuantity > 0
      ? Math.min(
          100,
          Math.round((issuance.grantedQuantity / issuance.goalQuantity) * 100),
        )
      : 0;

  function submit() {
    if (!issuance || belowMin) return;
    setError(null);
    setSuccess(null);
    // One idempotency token per user-initiated donation; a retry of this same
    // click reuses it so the PG never double-charges.
    const idempotencyKey = crypto.randomUUID();
    startTransition(async () => {
      const res = await donateMochiAction({
        handle,
        streamerId,
        donationAmountKrw: amount,
        idempotencyKey,
      });
      if (res.ok) {
        setSuccess(res.mochiGranted);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="rounded-xl border border-line-2 bg-card p-6">
      <Eyebrow>{t("title")}</Eyebrow>
      <p className="mt-1.5 text-base text-body">
        {t("subtitle", { name: creatorName })}
      </p>

      {!open || !issuance ? (
        <p className="mt-5 text-base text-muted">{t("notOnSale")}</p>
      ) : (
        <div className="mt-5">
          {/* current holding balance */}
          <div className="flex items-center justify-between rounded-lg bg-panel px-4 py-3">
            <span className="text-xs font-semibold text-muted-2">
              {t("myBalance")}
            </span>
            <span className="flex items-center gap-1.5 text-base font-extrabold text-ink">
              <Mochi width={16} height={12} className="text-coral-deep" />
              {formatCount(balance)}
            </span>
          </div>

          <p className="mt-4 text-sm text-muted">
            {t("mochiRate", { price })}
          </p>

          {/* Donation amount: preset grid, then a custom field. A <span>, not a
              <label>: the presets are buttons and the custom field only appears
              once 직접 입력 is chosen, so there's no single control this could
              point `htmlFor` at — and a label with no target is worse than
              none. The field carries the same text as its aria-label. */}
          <span className="mb-1.5 mt-4 block text-xs font-semibold text-muted-2">
            {t("amountLabel")}
          </span>
          {/* Four presets on one row and 직접 입력 on its own: as a fifth equal
              column it was narrower than its two-word label and wrapped to
              직접 / 입력 at every desktop width. */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {DONATION_PRESET_AMOUNTS_KRW.map((v) => (
              <Button
                key={v}
                type="button"
                variant={!customMode && amount === v ? "primary" : "secondary"}
                aria-pressed={!customMode && amount === v}
                disabled={pending}
                onClick={() => {
                  setCustomMode(false);
                  setAmount(v);
                }}
              >
                {formatKrw(v)}
              </Button>
            ))}
            <Button
              type="button"
              variant={customMode ? "primary" : "secondary"}
              aria-pressed={customMode}
              disabled={pending}
              onClick={() => setCustomMode(true)}
              className="col-span-2 sm:col-span-4"
            >
              {t("customAmount")}
            </Button>
          </div>
          {customMode && (
            <Input
              type="number"
              min={1}
              max={MOCHI_MAX_PURCHASE_KRW}
              value={amount}
              disabled={pending}
              aria-label={t("amountLabel")}
              onChange={(e) => {
                const n = Math.trunc(Number(e.target.value));
                // Clamp on the way in — typing past the cap silently snaps back
                // to it rather than letting the donate button submit a doomed
                // value.
                setAmount(
                  Number.isFinite(n) && n >= 1
                    ? Math.min(n, MOCHI_MAX_PURCHASE_KRW)
                    : 1,
                );
              }}
              fieldClassName="mt-2 w-full"
              className="text-center"
            />
          )}
          {atMax && (
            // The raw number, not a compact form — a limit has to be exact, and
            // "100만" is both imprecise and awkward next to a typed figure. ICU
            // formats the number arg with locale grouping.
            <p className="mt-1.5 text-2xs text-muted">
              {t("amountMaxHint", { max: MOCHI_MAX_PURCHASE_KRW })}
            </p>
          )}

          {/* derived bonus preview */}
          <div className="mt-4 flex min-h-6 items-center">
            {!belowMin && (
              <span className="flex items-center gap-1.5 text-sm text-muted-2">
                <Mochi width={16} height={12} className="text-coral-deep" />
                {/* One inline run: as direct flex children, the sentence's
                    text nodes each took the row's gap and the number floated
                    between two spaces. */}
                <span>
                  {t.rich("bonusPreview", {
                    count: bonusPreview,
                    n: () => <MochiTicker value={bonusPreview} />,
                  })}
                </span>
              </span>
            )}
          </div>
          {belowMin && (
            <p className="mt-1 text-xs font-semibold text-live">
              {t("belowMinHint", { price })}
            </p>
          )}

          {/* soft-goal progress */}
          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-line-4">
              <div
                className="h-full rounded-full bg-coral transition-all"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-2xs text-muted">
              {t("goalProgress", { percent })}
            </p>
          </div>

          {/* submit */}
          <div className="mt-5">
            {loggedIn ? (
              <Button
                type="button"
                variant="primary"
                size="lg"
                className="w-full"
                loading={pending}
                disabled={belowMin}
                onClick={submit}
              >
                {pending ? t("submitting") : t("submitButton", { amount })}
              </Button>
            ) : (
              <ButtonLink
                href="/login"
                variant="primary"
                size="lg"
                className="w-full"
              >
                {t("submitButton", { amount })}
              </ButtonLink>
            )}
          </div>

          {success !== null && (
            <DonationSuccess
              message={t("success", { count: success })}
              nudge={
                nowFollowing ? null : (
                  <button
                    type="button"
                    onClick={onFollowClick}
                    disabled={followPending}
                    data-nudge
                    className="mt-2.5 flex items-center gap-1.5 rounded-md bg-white px-3 py-2 text-xs font-bold text-ink transition-colors hover:text-coral-deep disabled:opacity-60"
                  >
                    <IconHeart width={14} height={14} />
                    {t("followNudge", { name: creatorName })}
                  </button>
                )
              }
            />
          )}
          {error && (
            <InlineMessage tone="error" className="mt-3">
              {t(`errors.${error}`)}
              {/* The one refusal a fan can actually do something about. The
                  gate has been enforced since the eligibility work; until
                  /guardian-consent existed there was nowhere to send them, so
                  this said no and stopped there. `next` brings them back to
                  the creator they were trying to support. */}
              {/* Both refusals a fan can act on get a way out. Without this the
                  gate is just a wall with an explanation. */}
              {error === "emailNotVerified" && (
                <Link href="/settings" className="mt-1.5 block font-bold underline">
                  {t("emailVerifyCta")}
                </Link>
              )}
              {error === "guardianRequired" && (
                <Link
                  href={`/guardian-consent?next=${encodeURIComponent(`/s/${handle}/donate`)}`}
                  className="mt-1.5 block font-bold underline"
                >
                  {t("guardianCta")}
                </Link>
              )}
            </InlineMessage>
          )}

          {/* non-financial disclosure — the refund terms it summarises live at /refund */}
          <p className="mt-5 text-2xs leading-relaxed text-muted">
            {t("disclosure")}{" "}
            <Link href="/refund" className="underline hover:text-body">
              {t("disclosureLink")}
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * The one genuinely emotional moment in the product — a fan just sent money to
 * someone they like — and it used to appear as an instant green rectangle. The
 * panel rises in, the mochi lands with a soft squash (it is a mochi: it should
 * give a little), and the follow nudge arrives a beat later so the two aren't
 * competing for the same glance.
 *
 * Mount-time animation is fine here, unlike page content: this only ever
 * appears after a click, never in server-rendered HTML.
 */
function DonationSuccess({
  message,
  nudge,
}: {
  message: string;
  nudge: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        gsap.from(ref.current, { opacity: 0, duration: 0.2 });
        return;
      }
      const tl = gsap.timeline();
      tl.from(ref.current, { opacity: 0, y: 6, scale: 0.98, duration: 0.28 })
        .from(
          "[data-mochi]",
          { y: -14, scaleY: 1.15, scaleX: 0.9, opacity: 0, duration: 0.22, ease: "power2.in" },
          0.05,
        )
        .to("[data-mochi]", { scaleY: 0.78, scaleX: 1.18, duration: 0.09, ease: "power1.out" })
        .to("[data-mochi]", { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1.1, 0.45)" })
        .from("[data-nudge]", { opacity: 0, y: 4, duration: 0.24 }, 0.18);
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className="mt-3 rounded-md bg-sage-bg px-4 py-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-sage">
        <span data-mochi className="inline-flex origin-bottom">
          <Mochi width={18} height={14} className="text-coral-deep" />
        </span>
        {message}
      </p>
      {nudge}
    </div>
  );
}

/**
 * The bonus count, rolling from the old value to the new one when the amount
 * changes — so switching ₩5,000 → ₩10,000 reads as "more", not as a digit
 * swapped in place. Writes to React's own text node (see CountUp for why).
 */
function MochiTicker({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);

  useGSAP(
    () => {
      const text = ref.current?.firstChild;
      const from = shown.current;
      if (!text || from === value || prefersReducedMotion()) {
        shown.current = value;
        return;
      }
      const state = { n: from };
      text.nodeValue = String(from);
      gsap.to(state, {
        n: value,
        duration: 0.45,
        ease: "power2.out",
        onUpdate: () => {
          shown.current = Math.round(state.n);
          text.nodeValue = String(shown.current);
        },
      });
    },
    // Kill the previous roll on a quick second click, or two tweens fight
    // over the same text node.
    { dependencies: [value], revertOnUpdate: true },
  );

  return (
    <b ref={ref} className="font-extrabold tabular-nums text-ink">
      {value}
    </b>
  );
}
