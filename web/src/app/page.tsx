import Link from "next/link";
import { demonstrationListings } from "../lib/fixtures";
import { opportunityCategories, toPublicOpportunity } from "../lib/opportunity";

const deadlineFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});

export default function Home() {
  const listings = demonstrationListings
    .map(({ opportunity, publication }) => toPublicOpportunity(opportunity, publication))
    .filter((listing) => listing !== null)
    .sort((first, second) => first.deadline.localeCompare(second.deadline));

  return (
    <>
      <header className="border-b border-line bg-white">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link href="/" className="text-2xl font-bold tracking-tight text-forest">Yarpoe</Link>
          <a href="#opportunities" className="text-sm font-semibold text-forest underline-offset-4 hover:underline">
            Browse opportunities
          </a>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-5 pt-8 pb-16 sm:px-8 sm:pt-12">
        <section aria-labelledby="intro-title" className="rounded-3xl bg-forest px-6 py-10 text-white sm:px-12 sm:py-14">
          <h1 id="intro-title" className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Find education and career opportunities
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-tint sm:text-lg">
            Explore internships, scholarships, fellowships, and jobs in one place. Yarpoe is being built for students and professionals in the Tibetan community.
          </p>
        </section>

        <section id="opportunities" aria-labelledby="opportunities-title" className="mt-10 scroll-mt-6">
          <h2 id="opportunities-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Example opportunities
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            These fictional listings show how Yarpoe will present opportunities. Applications are unavailable in this demo.
          </p>

          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {listings.map((listing) => (
              <li key={listing.id}>
                <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 sm:p-6">
                  <p className="self-start rounded-full bg-tint px-3 py-1 text-sm font-semibold text-forest">
                    {opportunityCategories[listing.type]}
                  </p>
                  <h3 className="mt-4 text-xl leading-snug font-semibold">{listing.title}</h3>
                  <p className="mt-1 text-sm font-medium text-muted">{listing.organisationName}</p>
                  <p className="mt-3 pb-5 text-sm leading-relaxed text-muted">{listing.description}</p>
                  <p className="mt-auto border-t border-line pt-4 text-sm font-semibold text-forest">
                    Example deadline{" "}
                    <time dateTime={listing.deadline}>
                      {deadlineFormatter.format(new Date(listing.deadline + "T00:00:00Z"))}
                    </time>
                  </p>
                </article>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
