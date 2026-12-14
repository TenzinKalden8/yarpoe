import Link from "next/link";
import { requireEditor } from "../../lib/admin-session";
import { listEditorialListings } from "../../lib/editorial-listings";
import { Deadline } from "../../components/listings";
import { OperationFeedback, PublicationControl, secondaryButton, StatusBadge } from "./listing-controls";
import { ListingForm } from "./listing-form";

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  await requireEditor();
  const [listings, { notice }] = await Promise.all([listEditorialListings(), searchParams]);
  const now = new Date();
  const counts = { approved: 0, draft: 0, withdrawn: 0 };
  for (const { status } of listings) counts[status] += 1;
  const summary = [
    ["Total", listings.length], ["Published", counts.approved], ["Draft", counts.draft], ["Withdrawn", counts.withdrawn],
  ] as const;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Manage opportunities</h1>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="#create" className={secondaryButton}>Create opportunity</Link>
          <form method="post" action="/admin/session">
            <button name="action" value="logout" className="font-semibold text-forest underline">Sign out</button>
          </form>
        </div>
      </div>
      <OperationFeedback notice={notice} />
      <dl aria-label="Editorial inventory summary" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summary.map(([label, count]) => (
          <div key={label} className="rounded-xl border border-line bg-white p-4">
            <dt className="text-sm font-medium text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="editorial-title" className="space-y-3">
        <h2 id="editorial-title" className="text-xl font-semibold">Editorial listings</h2>
        {listings.length ? (
          <ul className="space-y-3">
            {listings.map(({ fields, status }) => (
              <li key={fields.id} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold break-words">{fields.title}</h3>
                    <StatusBadge status={status} />
                  </div>
                  <Deadline value={fields.deadline} now={now} />
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <Link href={`/admin/listings/${fields.id}`} aria-label={`Edit ${fields.title}`} className={secondaryButton}>Edit</Link>
                  <Link href={`/admin/listings/${fields.id}?preview=1`} aria-label={`Preview ${fields.title}`} className={secondaryButton}>Preview</Link>
                  <PublicationControl id={fields.id} status={status} from="dashboard" />
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">No editorial listings yet.</p>}
      </section>
      <section id="create" aria-labelledby="create-title" className="scroll-mt-6 space-y-3">
        <h2 id="create-title" className="text-xl font-semibold">Create an opportunity</h2>
        <ListingForm />
      </section>
    </>
  );
}
