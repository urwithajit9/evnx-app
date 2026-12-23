/**
 * The panel beside the signed-out forms: why the password is safe to type here.
 *
 * ⚠️ Every sentence is a claim about the architecture, so each one matches what
 * evnx.dev/security says (`trust.ts` in evnx-web). In particular the
 * server DOES see variable names (DATABASE_URL), so "it only holds ciphertext"
 * is not true of everything and is not said here.
 */

import { DOCS, docsUrl, webUrl } from "@/lib/config";

const POINTS = [
  {
    title: "Your master password is never sent",
    body: "Signing in proves you know it. The password itself stays on this device.",
  },
  {
    title: "The server cannot read your values",
    body: "It stores them encrypted, and full access to its database does not change that. It does see variable names.",
  },
  {
    title: "One account, browser and terminal",
    body: "Push a file from one and it comes out of the other byte for byte.",
  },
];

const LINK =
  "text-[var(--brand-400)] underline-offset-4 hover:underline";

export function TrustPanel() {
  return (
    <aside
      aria-label="How evnx protects your files"
      className="hidden border-l border-[var(--border-subtle)] bg-[var(--bg-void)] lg:block"
    >
      {/* Sticky: the register form is taller than a laptop screen. */}
      <div className="sticky top-0 flex min-h-svh flex-col justify-center px-10 py-12 xl:px-16">
        <div className="max-w-lg">
          <p className="page-title text-4xl leading-[1.1] xl:text-5xl">
            Your .env files,{" "}
            <span className="text-[var(--brand-500)]">
              encrypted before they leave this browser.
            </span>
          </p>

          <ul className="mt-10 space-y-6">
            {POINTS.map(({ title, body }) => (
              <li key={title}>
                <p className="text-base font-semibold">{title}</p>
                <p className="mt-1 text-base text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>

          <div className="terminal mt-10 overflow-x-auto rounded-lg border border-[var(--border-muted)] px-4 py-3 text-sm leading-relaxed">
            <Line>evnx cloud push</Line>
            <Line>evnx cloud pull</Line>
          </div>

          <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <a href={docsUrl(DOCS.cloudArchitecture)} className={LINK}>
              How the encryption works
            </a>
            <a href={webUrl("/security")} className={LINK}>
              What the server holds
            </a>
          </p>
        </div>
      </div>
    </aside>
  );
}

function Line({ children }: { children: string }) {
  return (
    <p className="whitespace-nowrap">
      <span aria-hidden className="select-none text-[var(--terminal-prompt)]">
        ${" "}
      </span>
      {children}
    </p>
  );
}
