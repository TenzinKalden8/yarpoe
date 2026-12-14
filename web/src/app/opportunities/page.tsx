import type { Metadata } from "next";
import Link from "next/link";
import { DemoNotice, DiscoveryUnavailable, OpportunityCards } from "../../components/listings";
import { filterOpportunities } from "../../lib/discovery";
import { listOpportunities } from "../../lib/opportunity-data";
import { opportunityCategories } from "../../lib/opportunity";

export const metadata: Metadata = { title: "Browse opportunities | Yarpoe" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string | string[]; category?: string | string[] }>;

export default async function Catalogue({ searchParams }: { searchParams: SearchParams }) {
  const { q, category } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 120).trim() : "";
  const selected = typeof category === "string" && Object.hasOwn(opportunityCategories, category) ? category : "";
  const result = await listOpportunities();
  const listings = result.available ? filterOpportunities(result.value, query, selected) : null;

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
      <h1 className="mb-2 text-4xl font-semibold tracking-tight">Browse opportunities</h1>
      <DemoNotice />
      <form action="/opportunities" className="mt-6 flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1 text-sm font-semibold">
          Search opportunities
          <input name="q" type="search" maxLength={120} defaultValue={query} placeholder="Title, organisation, or keyword" className="min-w-0 rounded-lg border border-muted px-3 py-2 font-normal" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Category
          <select name="category" defaultValue={selected} className="rounded-lg border border-muted bg-white px-3 py-2 font-normal">
            <option value="">All categories</option>
            {Object.entries(opportunityCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button type="submit" className="rounded-lg bg-forest px-5 py-2 font-semibold text-white hover:bg-ink">Search</button>
      </form>
      {listings ? (
        <>
          <div className="my-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{listings.length} {listings.length === 1 ? "result" : "results"}</h2>
            {(query || selected) && <Link href="/opportunities" className="font-semibold text-forest underline">Clear filters</Link>}
          </div>
          {listings.length ? <OpportunityCards listings={listings} now={new Date()} /> : <p className="text-muted">No opportunities match your search.</p>}
        </>
      ) : <div className="mt-5"><DiscoveryUnavailable /></div>}
    </main>
  );
}
