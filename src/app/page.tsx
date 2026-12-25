/**
 * `/` is a signpost, not a page.
 *
 * It used to be a second landing page: a visitor who chose "Create a free
 * account" on evnx.dev, or typed this address, met another introduction before
 * any form. That message now sits beside the forms themselves, in
 * `components/auth/trust-panel.tsx`.
 *
 *   * keys unlocked in this tab → the vaults
 *   * anything else             → sign in
 *
 * `public/_redirects` sends a direct visit to `/login/` before this ever loads. A
 * direct visit is always signed out, because a reload drops the tokens and the
 * master key. This component covers what that rule cannot see: a client-side
 * navigation to `/` from inside the app, and `next dev`.
 */

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useKeyStore } from "@/stores/keyStore";

export default function Home() {
  const router = useRouter();
  const unlocked = useKeyStore((s) => s.unlocked);

  useEffect(() => {
    router.replace(unlocked ? "/vaults/" : "/login/");
  }, [unlocked, router]);

  return (
    <main className="flex min-h-svh items-center justify-center px-6 text-muted-foreground">
      <p>
        Opening evnx…{" "}
        <Link href="/login/" className="underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </main>
  );
}
