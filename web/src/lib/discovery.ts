import { toPublicOpportunity, type PublicOpportunity } from "./opportunity.ts";

type Listing = { opportunity: unknown; publication: unknown };

export function publicCatalogue(records: readonly Listing[]): PublicOpportunity[] {
  return records
    .map(({ opportunity, publication }) => toPublicOpportunity(opportunity, publication))
    .filter((listing) => listing !== null)
    .sort((a, b) => a.deadline.localeCompare(b.deadline) || a.id.localeCompare(b.id));
}

export function findPublicOpportunity(records: readonly Listing[], id: string) {
  return publicCatalogue(records).find((listing) => listing.id === id);
}

export function filterOpportunities(listings: readonly PublicOpportunity[], query: string, category: string) {
  const terms = query.trim().toLowerCase().split(/\s+/u).filter(Boolean);
  return listings.filter((listing) => {
    const searchable = `${listing.title} ${listing.organisationName} ${listing.description}`.toLowerCase();
    return (!category || listing.type === category) && terms.every((term) => searchable.includes(term));
  });
}

const indiaCalendar = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
});

export function activeFirst(listings: readonly PublicOpportunity[], now: Date) {
  const active: PublicOpportunity[] = [];
  const expired: PublicOpportunity[] = [];
  for (const listing of listings) {
    (isExpired(listing.deadline, now) ? expired : active).push(listing);
  }
  return [...active, ...expired];
}

export function isExpired(deadline: string, now: Date) {
  const parts = Object.fromEntries(indiaCalendar.formatToParts(now).map(({ type, value }) => [type, value]));
  return deadline < `${parts.year}-${parts.month}-${parts.day}`;
}
