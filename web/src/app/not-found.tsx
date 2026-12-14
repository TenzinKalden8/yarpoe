import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold">Page unavailable</h1>
      <p className="text-muted">This page may have moved or been withdrawn.</p>
      <Link href="/opportunities" className="font-semibold text-forest underline">Browse opportunities</Link>
    </main>
  );
}
