/**
 * Where to go after signing in.
 *
 * A person who picks "Team" on evnx.dev/pricing arrives at `/billing/?plan=team`
 * signed out. Between there and the plan they chose lie sign-in, or for a new
 * account registration, an email and then sign-in. `?next=` carries the
 * destination across the pages; `rememberPlan` carries it across the email,
 * whose link opens a new tab with nothing but a token in it.
 */

export const DEFAULT_AFTER_LOGIN = "/vaults/";

/**
 * Accept only a same-origin absolute path.
 *
 * ⚠️ `?next=` is an open-redirect hole by default: `?next=https://evil.example`
 * would make evnx's own sign-in page a phishing hop. Cases are in
 * `/selftest/redirect/`, which the browser tests run on every deploy.
 */
export function safeNext(raw: string | null): string {
  if (!raw) return DEFAULT_AFTER_LOGIN;
  if (!raw.startsWith("/")) return DEFAULT_AFTER_LOGIN;
  if (raw.startsWith("//")) return DEFAULT_AFTER_LOGIN;
  if (raw.includes("\\")) return DEFAULT_AFTER_LOGIN;
  return raw;
}

/** `path` with `next` attached, unless `next` is where sign-in leads anyway. */
export function withNext(path: string, next: string): string {
  if (next === DEFAULT_AFTER_LOGIN) return path;
  return `${path}?next=${encodeURIComponent(next)}`;
}

const KEY = "evnx-plan-after-signup";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Remember a chosen plan until the first sign-in, for at most a day.
 *
 * ⚠️ Billing addresses only. `next` can also be an invitation, and that address
 * holds a token: it must not be written to storage. An invited person has the
 * link in their inbox.
 */
export function rememberPlan(next: string) {
  if (!next.startsWith("/billing/")) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ next, at: Date.now() }));
  } catch {
    // Storage refused: they land on /vaults/ and Billing is in the nav.
  }
}

/** ⚠️ Returns a string or null, so `useSyncExternalStore` sees a stable value. */
function rememberedPlan(): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (typeof saved?.next !== "string" || typeof saved.at !== "number") return null;
    if (Date.now() - saved.at > MAX_AGE_MS) return null;
    return saved.next.startsWith("/billing/") ? saved.next : null;
  } catch {
    return null;
  }
}

export function forgetPlan() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored, then.
  }
}

/** The address bar first, then a plan remembered from registration. */
export function readNext(): string {
  const fromUrl = new URLSearchParams(window.location.search).get("next");
  return safeNext(fromUrl ?? rememberedPlan());
}
