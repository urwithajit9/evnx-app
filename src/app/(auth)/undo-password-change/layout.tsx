import type { Metadata } from "next";

export const metadata: Metadata = { title: "Undo a password change" };

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
