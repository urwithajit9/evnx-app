/**
 * Layout for the signed-out pages: register, sign-in, email verification, undo.
 *
 * A route group — `(auth)` never appears in a URL, so these stay at `/register`,
 * `/login` and `/verify-email`.
 *
 * ─── Two columns, and what the second one is for ─────────────────────────────
 *
 * Someone arrives here from evnx.dev and is asked, on the first screen, for a
 * password that can never be reset. The form alone does not say why that is safe
 * or that this is still evnx. The panel answers both, in evnx.dev's own type and
 * colours. It also replaces the landing page that used to sit at `/`.
 *
 * ⚠️ Hidden below `lg`, on purpose: on a phone it would push the form off the
 * first screen. Nothing on it is needed to use the form, and each form carries
 * its own short version of the same facts.
 */

import { TrustPanel } from "@/components/auth/trust-panel";
import { BrandMark } from "@/components/shell/brand-mark";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { DOCS, docsUrl, webUrl } from "@/lib/config";

const HEADER_LINK =
  "rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-[var(--bg-overlay)] hover:text-foreground";

const FOOTER_LINKS = [
  { href: webUrl("/terms"), label: "Terms" },
  { href: webUrl("/privacy"), label: "Privacy" },
  { href: webUrl("/security"), label: "Security" },
];

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex min-w-0 flex-col">
        <header className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
          {/* Out to evnx.dev, not "/": here "/" only leads back to sign-in. */}
          <BrandMark href={webUrl("/")} />
          <nav aria-label="Main" className="flex items-center gap-0.5">
            <a href={webUrl("/")} className={HEADER_LINK}>
              evnx.dev
            </a>
            <a href={docsUrl(DOCS.home)} className={HEADER_LINK}>
              Docs
            </a>
            <ThemeToggle />
          </nav>
        </header>

        {/* Taller controls than the dashboard's: these forms are the whole page,
            and they are filled in on phones. */}
        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 [&_[data-slot=button]]:h-10 [&_[data-slot=input]]:h-10">
          <div className="w-full max-w-md">{children}</div>
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-6 py-6 text-xs text-muted-foreground">
          {FOOTER_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="underline-offset-4 hover:text-foreground hover:underline"
            >
              {label}
            </a>
          ))}
        </footer>
      </div>

      <TrustPanel />
    </div>
  );
}
