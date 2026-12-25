/**
 * System / light / dark switch.
 *
 * ─── The default follows the OS, because evnx.dev does ───────────────────────
 *
 * evnx.dev and docs.evnx.dev follow the system setting with a manual override.
 * This page is one click away from both, so it does the same and offers the same
 * three choices in the same order. (It used to start dark for everyone, from
 * when evnx.dev was dark-only. See the note in globals.css.)
 *
 * The override is per site: localStorage is per origin, so a choice made on
 * evnx.dev does not reach here. The system setting does, and it is the default
 * on all three.
 *
 * ─── Why `localStorage` is the right store here ──────────────────────────────
 *
 * Normally this app keeps nothing in browser storage — tokens live in module
 * scope and keys live in the Worker, because both are credentials. A theme is
 * not. It reveals nothing, it is per-device by nature, and the alternative —
 * a server round trip — would make the choice vanish until after sign-in.
 *
 * ⚠️ Every read and write is guarded. `localStorage` throws outright in some
 * contexts (a private window with site data blocked, an embedded webview), and
 * an exception here would take the whole header down with it.
 */

"use client";

import { useSyncExternalStore } from "react";

export const THEME_KEY = "evnx-theme";

const ORDER = ["system", "light", "dark"] as const;
type Choice = (typeof ORDER)[number];

const LABEL: Record<Choice, string> = {
  system: "System theme",
  light: "Light theme",
  dark: "Dark theme",
};

/** ⚠️ Repeated in ThemeScript, which runs before any module is loaded. */
function readChoice(): Choice {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

const lightQuery = () => window.matchMedia("(prefers-color-scheme: light)");

/** Dark is the absence of the attribute; `:root` holds the dark values. */
function paint(choice: Choice) {
  const light = choice === "light" || (choice === "system" && lightQuery().matches);
  if (light) document.documentElement.setAttribute("data-theme", "light");
  else document.documentElement.removeAttribute("data-theme");
}

/**
 * The choice when storage refuses it (a private window). Without this the button
 * would cycle once and then appear stuck, since every read says "system".
 */
let unsaved: Choice | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): Choice {
  return unsaved ?? readChoice();
}

/**
 * The choice lives in localStorage, outside React, so `useSyncExternalStore`
 * reads it. That also gives cross-tab sync (`storage` fires in the OTHER tabs)
 * and follows the OS when it switches to dark in the evening.
 */
function subscribe(onChange: () => void) {
  const repaint = () => {
    paint(getSnapshot());
    onChange();
  };
  const media = lightQuery();
  listeners.add(onChange);
  window.addEventListener("storage", repaint);
  media.addEventListener("change", repaint);
  // If React ever discards the prerendered HTML (a hydration mismatch anywhere on
  // the page), it re-renders <html> without the attribute ThemeScript set.
  paint(getSnapshot());
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", repaint);
    media.removeEventListener("change", repaint);
  };
}

/** Prerender knows neither the choice nor the OS, so it says so. */
const getServerSnapshot = (): Choice | null => null;

export function ThemeToggle() {
  const current = useSyncExternalStore<Choice | null>(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const base =
    "flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-[var(--bg-overlay)] hover:text-foreground";

  // Same size as the button, so the header does not shift when it appears.
  if (current === null) return <span aria-hidden className={base} />;

  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];

  function apply(choice: Choice) {
    try {
      window.localStorage.setItem(THEME_KEY, choice);
      unsaved = null;
    } catch {
      // Storage refused. The theme still applies to this page; it will not be
      // remembered. A degraded convenience, not a broken page.
      unsaved = choice;
    }
    paint(choice);
    // `storage` does not fire in the tab that wrote it.
    listeners.forEach((notify) => notify());
  }

  return (
    <button
      type="button"
      onClick={() => apply(next)}
      title={`${LABEL[current]} (click for ${LABEL[next].toLowerCase()})`}
      aria-label={`${LABEL[current]}. Switch to ${LABEL[next].toLowerCase()}`}
      className={base}
    >
      {current === "light" ? <SunIcon /> : current === "dark" ? <MoonIcon /> : <SystemIcon />}
    </button>
  );
}

/**
 * Applied before first paint.
 *
 * Without this the page renders dark, React hydrates, and only then does light
 * apply — a visible flash on every load for anyone on a light system. It has to
 * be a blocking inline script in `<head>`; there is no React-shaped way to run
 * code before the first paint.
 *
 * ⚠️ The storage read has its own try. If it throws, the choice is "system", and
 * the OS setting must still apply.
 *
 * The CSP permits it: `script-src` includes `'unsafe-inline'`, which Next's own
 * hydration bootstrap already requires.
 */
export function ThemeScript() {
  const js = `(function(){var c;try{c=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}if(c==="light"||(c!=="dark"&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.setAttribute("data-theme","light")})()`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}

function SystemIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="1.75" y="2.5" width="12.5" height="8.5" rx="1.25" />
      <path d="M5.5 14h5M8 11v3" strokeLinecap="round" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <circle cx="8" cy="8" r="3.25" />
      <path d="M8 1v1.5M8 13.5V15M15 8h-1.5M2.5 8H1M12.95 3.05l-1.06 1.06M4.11 11.89l-1.06 1.06M12.95 12.95l-1.06-1.06M4.11 4.11L3.05 3.05" strokeLinecap="round" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M13.5 9.6A5.8 5.8 0 0 1 6.4 2.5a5.8 5.8 0 1 0 7.1 7.1z" strokeLinejoin="round" />
    </svg>
  );
}
