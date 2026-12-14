import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyLink } from "../../../components/copy-link";
import { Deadline, DemoNotice } from "../../../components/listings";
import { findPublicOpportunity } from "../../../lib/discovery";
import { demonstrationListings } from "../../../lib/fixtures";
import { opportunityCategories } from "../../../lib/opportunity";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = findPublicOpportunity(demonstrationListings, (await params).id);
  return { title: listing ? `${listing.title} | Yarpoe` : "Opportunity unavailable | Yarpoe" };
}

export default async function OpportunityDetail({ params }: Props) {
  const listing = findPublicOpportunity(demonstrationListings, (await params).id);
  if (!listing) notFound();

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-12">
      <Link href="/opportunities" className="text-sm font-semibold text-forest underline">Back to opportunities</Link>
      <article className="mt-5 space-y-5 rounded-2xl border border-line bg-white p-6 sm:p-10">
        <p className="text-sm font-semibold text-forest">{opportunityCategories[listing.type]}</p>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{listing.title}</h1>
          <p className="mt-2 font-medium text-muted">{listing.organisationName}</p>
        </div>
        <Deadline value={listing.deadline} now={new Date()} />
        <p className="leading-relaxed text-muted">{listing.description}</p>
        <p className="text-sm text-muted">Original source <a href={listing.sourceUrl} className="font-semibold text-forest underline">{listing.sourceName}</a></p>
        <DemoNotice />
        <div className="flex flex-col items-start gap-3 sm:flex-row">
          <a href={listing.applicationUrl} className="rounded-lg bg-forest px-4 py-2 font-semibold text-white hover:bg-ink">Open example application</a>
          <CopyLink />
        </div>
      </article>
    </main>
  );
}
