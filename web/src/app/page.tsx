import Link from "next/link";
import { DemoNotice, DiscoveryUnavailable, OpportunityCards } from "../components/listings";
import { listOpportunities } from "../lib/opportunity-data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const result = await listOpportunities();
  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
      <section className="rounded-3xl bg-forest px-6 py-10 text-white sm:px-12 sm:py-16">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          Find your next opportunity
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-tint sm:text-lg">
          Explore internships, scholarships, fellowships, and jobs for students and professionals in the Tibetan community.
        </p>
        <Link href="/opportunities" className="mt-7 inline-block rounded-lg bg-white px-5 py-3 font-semibold text-forest hover:bg-tint">
          Browse opportunities
        </Link>
      </section>

      <section aria-labelledby="featured-title" className="mt-10">
        <h2 id="featured-title" className="mb-2 text-2xl font-semibold tracking-tight sm:text-3xl">Example opportunities</h2>
        <DemoNotice />
        <div className="mt-5">
          {result.available ? <OpportunityCards listings={result.value} now={new Date()} /> : <DiscoveryUnavailable />}
        </div>
      </section>
    </main>
  );
}
