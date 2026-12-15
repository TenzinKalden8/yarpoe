import Link from "next/link";
import { notFound } from "next/navigation";
import { Deadline } from "../../../../components/listings";
import { requireEditor } from "../../../../lib/admin-session";
import { getEditorialListing } from "../../../../lib/editorial-listings";
import { opportunityCategories } from "../../../../lib/opportunity";
import { OperationFeedback, PublicationControl, secondaryButton, StatusBadge, withdrawButton } from "../../listing-controls";
import { ListingForm } from "../../listing-form";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string; withdraw?: string; from?: string; notice?: string }>;
};

export default async function EditorialListing({ params, searchParams }: Props) {
  await requireEditor();
  const { id } = await params;
  const [listing, { preview, withdraw, from, notice }] = await Promise.all([getEditorialListing(id), searchParams]);
  if (!listing) notFound();
  const { fields, status } = listing;
  const editPath = `/admin/listings/${id}`;
  const confirming = withdraw === "1" && status === "approved";
  const previewing = preview === "1" && !confirming;
  const returnTo = from === "dashboard" ? "dashboard" : "editor";

  return (
    <>
      <nav aria-label="Listing navigation" className="flex flex-wrap gap-2">
        <Link href="/admin" className={secondaryButton}>Back to dashboard</Link>
        {(previewing || confirming) && <Link href={editPath} className={secondaryButton}>Edit listing</Link>}
        {!previewing && !confirming && <Link href={`${editPath}?preview=1`} className={secondaryButton}>Preview listing</Link>}
      </nav>
      <h1 className="text-3xl font-semibold">{confirming ? "Withdraw opportunity" : previewing ? "Preview opportunity" : "Edit opportunity"}</h1>
      <OperationFeedback notice={notice} />
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={status} />
        <Deadline value={fields.deadline} now={new Date()} />
      </div>
      {confirming ? (
        <section aria-labelledby="confirm-withdraw" className="space-y-4 rounded-2xl border border-red-200 bg-white p-6">
          <h2 id="confirm-withdraw" className="text-xl font-semibold">Withdraw {fields.title}?</h2>
          <p className="text-muted">The opportunity will disappear from the website and mobile catalogues, and its public link will stop working. You can publish it again later.</p>
          <form method="post" action="/admin/mutate" className="flex flex-wrap gap-3">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="confirm" value="withdraw" />
            <input type="hidden" name="returnTo" value={returnTo} />
            <button name="action" value="withdraw" className={withdrawButton}>Confirm withdrawal</button>
            <Link href={returnTo === "dashboard" ? "/admin" : editPath} className={secondaryButton}>Cancel</Link>
          </form>
        </section>
      ) : previewing ? (
        <article className="space-y-3 rounded-2xl border border-line bg-white p-6">
          <p className="font-semibold text-forest">{opportunityCategories[fields.type]}</p>
          <h2 className="text-2xl font-semibold">{fields.title}</h2>
          <p>{fields.organisationName}</p>
          <p className="whitespace-pre-wrap text-muted">{fields.description}</p>
          <p><a className="text-forest underline" href={fields.sourceUrl}>{fields.sourceName}</a></p>
          <p><a className="text-forest underline" href={fields.applicationUrl}>Review application destination</a></p>
        </article>
      ) : (
        <>
          <ListingForm key={id} listing={fields} />
          <PublicationControl id={id} status={status} from="editor" />
        </>
      )}
    </>
  );
}
