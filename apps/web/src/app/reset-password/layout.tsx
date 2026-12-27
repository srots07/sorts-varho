import type { Metadata } from "next";

/** Not for search results. */
export const metadata: Metadata = { title: "Set a New Password | SORTS VAHRO", robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
