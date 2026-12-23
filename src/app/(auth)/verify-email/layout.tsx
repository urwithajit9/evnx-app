import type { Metadata } from "next";

export const metadata: Metadata = { title: "Verify your email" };

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
