import type { Metadata } from "next";

export const metadata: Metadata = { title: "Vault access" };

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
