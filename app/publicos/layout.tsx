import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Torneos públicos",
  description: "Torneos abiertos a los que apuntarte.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
