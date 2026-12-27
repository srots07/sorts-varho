import type { Metadata } from "next";

/** Not for search results. */
export const metadata: Metadata = { title: "Login | SORTS VAHRO", robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
