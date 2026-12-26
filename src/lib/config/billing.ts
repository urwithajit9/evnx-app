/**
 * Whether the app invites a free user to pay.
 *
 * Checkout has been live since 2026-10-10. This is the way to switch the
 * invitation off again, for instance during an incident at Paddle.
 *
 * ─── Where it is set ────────────────────────────────────────────────────────
 *
 * In `.github/workflows/deploy.yml`, in the Build step. ⚠️ NOT in the Cloudflare
 * dashboard: GitHub Actions builds this app and Cloudflare only receives the
 * files, so a variable set there never reaches the bundle. The notes used to say
 * otherwise, and the flag stayed off for two months after checkout went live.
 *
 * It has a twin. evnx-web reads the same variable name for the pricing page's
 * Team button, and Cloudflare Pages builds that one, so there it IS set in the
 * dashboard (project evnx-web). Two builds, two places.
 *
 * ─── What it does not do ────────────────────────────────────────────────────
 *
 * It does not hide `/billing/`, and it does not decide whether money moves: the
 * server's `PADDLE_ENVIRONMENT` does.
 */

/**
 * Whether the app may invite someone to pay.
 *
 * ⚠️ Compared against the string `"true"`, not coerced. `NEXT_PUBLIC_*` values
 * arrive as strings, and `Boolean("false")` is `true` — which would turn an
 * explicit *off* into an on.
 */
export const BILLING_LIVE = process.env.NEXT_PUBLIC_BILLING_LIVE === "true";

/** Where an upgrade CTA points, or `null` when there should not be one. */
export function upgradeHref(): string | null {
  return BILLING_LIVE ? "/billing/" : null;
}
