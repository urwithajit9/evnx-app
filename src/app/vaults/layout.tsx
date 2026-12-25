import type { Metadata } from "next";

// A page under this one loses the root's title template unless it is repeated.
export const metadata: Metadata = { title: { absolute: "Vaults | evnx", template: "%s | evnx" } };

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
