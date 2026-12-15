import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Planes de club",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
