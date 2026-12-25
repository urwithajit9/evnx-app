import type { Metadata } from "next";

export const metadata: Metadata = { title: "Commands" };

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
