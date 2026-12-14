import Link from "next/link";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-8 sm:px-8 sm:py-12">
      <Link href="/admin" className="font-semibold text-forest underline underline-offset-4">Editorial dashboard</Link>
      {children}
    </main>
  );
}
