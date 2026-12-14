import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yarpoe | Opportunity discovery demo",
  description: "Explore a demonstration of Yarpoe, an opportunity catalogue for the Tibetan community.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="border-b border-line bg-white">
          <nav aria-label="Main navigation" className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
            <Link href="/" className="text-2xl font-bold tracking-tight text-forest">Yarpoe</Link>
            <Link href="/opportunities" className="text-sm font-semibold text-forest underline-offset-4 hover:underline">Opportunities</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
