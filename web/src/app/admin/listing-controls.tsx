import Link from "next/link";
import type { EditorialStatus } from "../../lib/editorial-listings";

const statusStyles = {
  draft: { label: "Draft", color: "bg-amber-100 text-amber-900" },
  approved: { label: "Published", color: "bg-green-100 text-green-900" },
  withdrawn: { label: "Withdrawn", color: "bg-slate-200 text-slate-800" },
} as const;

export const secondaryButton = "inline-flex items-center rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-forest hover:bg-tint";
export const publishButton = "rounded-lg bg-forest px-3 py-2 text-sm font-semibold text-white hover:bg-ink";
export const withdrawButton = "inline-flex items-center rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-800 hover:bg-red-50";

export function StatusBadge({ status }: { status: EditorialStatus }) {
  const { label, color } = statusStyles[status];
  return <span className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${color}`}>{label}</span>;
}

const messages = {
  created: "Draft created.",
  saved: "Changes saved.",
  published: "Opportunity published.",
  withdrawn: "Opportunity withdrawn.",
  invalid: "Changes could not be saved. Check the required fields, calendar date, and HTTPS links.",
  missing: "This editorial listing is unavailable.",
  unavailable: "The operation could not be completed. Please try again.",
} as const;

export function OperationFeedback({ notice }: { notice?: string }) {
  if (!notice || !Object.hasOwn(messages, notice)) return null;
  const error = notice === "invalid" || notice === "missing" || notice === "unavailable";
  return (
    <p role={error ? "alert" : "status"} className={`rounded-lg border px-4 py-3 font-medium ${error
      ? "border-red-200 bg-red-50 text-red-900"
      : "border-green-200 bg-green-50 text-green-900"}`}>
      {messages[notice as keyof typeof messages]}
    </p>
  );
}

export function PublicationControl({ id, status, from }: {
  id: string; status: EditorialStatus; from: "dashboard" | "editor";
}) {
  if (status === "approved") {
    return <Link href={`/admin/listings/${id}?withdraw=1&from=${from}`} className={withdrawButton}>Withdraw</Link>;
  }
  return (
    <form method="post" action="/admin/mutate">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="returnTo" value={from} />
      <button name="action" value="publish" className={publishButton}>Publish to web and mobile</button>
    </form>
  );
}
