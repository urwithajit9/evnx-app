import type { Metadata } from "next";
import { QueryProvider } from "@/lib/api/query-provider";
import { ThemeScript } from "@/components/shell/theme-toggle";
import "./globals.css";
import { IBM_Plex_Mono, IBM_Plex_Sans, Fraunces } from "next/font/google";
import { cn } from "@/lib/utils";

// Self-hosted at build time by next/font — which matters, because the CSP is
// `font-src 'self'` and a Google Fonts <link> would be blocked SILENTLY,
// falling back to system sans with no error anywhere.
//
// ⚠️ No `weight` on Plex Sans. It is a variable font on Google Fonts, and asking
// for fixed weights returns `/l/font?kit=…&skey=…` URLs that Turbopack's font
// loader refuses. evnx-web hit this first; same fix.
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  // ⚠️ A page under `(auth)`, `/vaults/`, … sets its own title in a small
  // `layout.tsx` beside it: every page here is a client component, and a client
  // component cannot export metadata.
  metadataBase: new URL("https://app.evnx.dev"),
  // The card shown when a link to the app is shared. A plain file: rendering it
  // at build time would need the fonts in a second format. Source: the panel on
  // the sign-in page.
  openGraph: {
    type: "website",
    siteName: "evnx",
    title: "evnx: your .env files, encrypted before they leave the browser",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Your .env files, encrypted before they leave this browser. evnx" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  title: { default: "evnx", template: "%s | evnx" },
  description:
    "Zero-knowledge encrypted sync for .env files. Your secrets are encrypted in this browser — the server cannot read their values.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning is required, not cosmetic. ThemeScript sets
    // data-theme on this element BEFORE React hydrates, so the server HTML and
    // the client DOM legitimately differ on exactly that attribute. React
    // otherwise reports a mismatch it says it "won't patch up", which is both
    // alarming and untrue — the attribute is correct; React simply did not put
    // it there. The suppression is scoped to this one element.
    <html
      lang="en"
      className={cn(sans.variable, mono.variable, display.variable)}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="antialiased">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
