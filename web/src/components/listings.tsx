import Link from "next/link";
import { activeFirst, isExpired } from "../lib/discovery";
import { opportunityCategories, type PublicOpportunity } from "../lib/opportunity";

const dateFormatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

export function DemoNotice() {
  return <p className="text-sm leading-relaxed text-muted">Fictional listings for demonstration. Application and source links point to example pages.</p>;
}

export function DiscoveryUnavailable() {
  return <p role="status" className="rounded-lg border border-line bg-white p-4 text-muted">Opportunities are temporarily unavailable. Please try again shortly.</p>;
}

export function Deadline({ value, now }: { value: string; now: Date }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-muted">
      <span>Apply by <time dateTime={value}>{dateFormatter.format(new Date(value + "T00:00:00Z"))}</time></span>
      {isExpired(value, now) && <span className="rounded bg-red-50 px-2 py-1 text-red-800">Expired</span>}
    </p>
  );
}

export function OpportunityCards({ listings, now }: { listings: PublicOpportunity[]; now: Date }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {activeFirst(listings, now).map((listing) => (
        <li key={listing.id}>
          <article className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-white p-5 sm:p-6">
            <p className="self-start rounded-full bg-tint px-3 py-1 text-sm font-semibold text-forest">{opportunityCategories[listing.type]}</p>
            <div>
              <h3 className="text-xl font-semibold leading-snug">
                <Link prefetch={false} href={`/opportunities/${encodeURIComponent(listing.id)}`} className="text-forest underline-offset-4 hover:underline">{listing.title}</Link>
              </h3>
              <p className="mt-1 text-sm font-medium text-muted">{listing.organisationName}</p>
            </div>
            <p className="text-sm leading-relaxed text-muted">{listing.description}</p>
            <div className="mt-auto border-t border-line pt-3"><Deadline value={listing.deadline} now={now} /></div>
          </article>
        </li>
      ))}
    </ul>
  );
}
