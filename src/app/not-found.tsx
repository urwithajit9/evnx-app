/**
 * The 404 page. The export writes it to `out/404.html`, which Cloudflare Pages
 * serves, with a 404 status, for any address that is not a file.
 *
 * ⚠️ No "back to your vaults": a visit that lands here is a full page load, so it
 * is signed out whatever the person was doing before.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/shell/brand-mark";
import { Button } from "@/components/ui/button";
import { DOCS, docsUrl, webUrl } from "@/lib/config";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center px-4 sm:px-6">
        <BrandMark href={webUrl("/")} />
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-14">
        <div className="max-w-md">
          <h1 className="page-title text-3xl font-semibold">Page not found</h1>
          <p className="mt-3 text-base text-muted-foreground">
            There is nothing at this address. A link may be cut short, or the page
            may have moved. Your vaults are not affected.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/login/">Sign in</Link>
            </Button>
            <Button asChild variant="outline">
              <a href={docsUrl(DOCS.home)}>Read the docs</a>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
