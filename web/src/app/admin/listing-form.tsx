import { opportunityCategories, type PublicOpportunity } from "../../lib/opportunity";

const inputClass = "mt-1 block w-full rounded-lg border border-muted p-2 font-normal";
export const adminButton = "rounded-lg bg-forest px-4 py-2 font-semibold text-white";

export function ListingForm({ listing }: { listing?: PublicOpportunity }) {
  return (
    <form method="post" action="/admin/mutate" className="space-y-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <input type="hidden" name="action" value={listing ? "edit" : "create"} />
      <input type="hidden" name="returnTo" value={listing ? "editor" : "dashboard"} />
      {listing && <input type="hidden" name="id" value={listing.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="font-medium">Title
          <input className={inputClass} name="title" defaultValue={listing?.title} required maxLength={120} />
        </label>
        <label className="font-medium">Organisation name
          <input className={inputClass} name="organisationName" defaultValue={listing?.organisationName} required maxLength={120} />
        </label>
        <label className="font-medium">Category
          <select className={inputClass} name="type" defaultValue={listing?.type ?? "internship"}>
            {Object.entries(opportunityCategories).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
        <label className="font-medium">Application deadline
          <input className={inputClass} name="deadline" type="date" defaultValue={listing?.deadline} required />
        </label>
      </div>
      <label className="block font-medium">Description
        <textarea className={inputClass} name="description" rows={5} defaultValue={listing?.description} required maxLength={4000} />
      </label>
      <label className="block font-medium">External application URL
        <input className={inputClass} name="applicationUrl" type="url" defaultValue={listing?.applicationUrl} required maxLength={2048} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="font-medium">Original source name
          <input className={inputClass} name="sourceName" defaultValue={listing?.sourceName} required maxLength={120} />
        </label>
        <label className="font-medium">Original source URL
          <input className={inputClass} name="sourceUrl" type="url" defaultValue={listing?.sourceUrl} required maxLength={2048} />
        </label>
      </div>
      <button className={adminButton}>{listing ? "Save changes" : "Create draft"}</button>
    </form>
  );
}
