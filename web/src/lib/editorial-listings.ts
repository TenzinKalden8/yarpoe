import "server-only";
import { FieldPath, FieldValue, Timestamp } from "firebase-admin/firestore";
import { editorialOwner, isEditorialId } from "./admin-policy";
import { verifyEditor } from "./admin-session";
import { getEmulatorFirestore } from "./firebase-admin";
import { toPublicOpportunity, type PublicOpportunity } from "./opportunity";

export type EditorialStatus = "draft" | "approved" | "withdrawn";

type EditorialListing = { fields: PublicOpportunity; status: EditorialStatus };

function editorialRecord(id: string, opportunity: FirebaseFirestore.DocumentData | undefined, publication: FirebaseFirestore.DocumentData | undefined): EditorialListing | null {
  if (opportunity?.ownerUid !== editorialOwner || !(opportunity.deadline instanceof Timestamp)) return null;
  const status = publication?.status;
  if (status !== "draft" && status !== "approved" && status !== "withdrawn") return null;
  if (opportunity.published !== (status === "approved")) return null;
  const fields = toPublicOpportunity(
    { ...opportunity, id, published: true, deadline: opportunity.deadline.toDate().toISOString().slice(0, 10) },
    { ...publication, id, status: "approved" },
  );
  return fields ? { fields, status } : null;
}

export async function listEditorialListings() {
  const db = getEmulatorFirestore();
  const result: EditorialListing[] = [];
  const query = db.collection("opportunities").where("ownerUid", "==", editorialOwner)
    .orderBy(FieldPath.documentId()).limit(100);
  let page = await query.get();
  while (!page.empty) {
    const publications = await db.getAll(...page.docs.map(({ id }) => db.collection("webPublications").doc(id)));
    const byId = new Map(publications.map((doc) => [doc.id, doc.data()]));
    for (const doc of page.docs) {
      const listing = editorialRecord(doc.id, doc.data(), byId.get(doc.id));
      if (listing) result.push(listing);
    }
    if (page.size < 100) break;
    page = await query.startAfter(page.docs[page.docs.length - 1]).get();
  }
  return result;
}

export async function getEditorialListing(id: string) {
  if (!isEditorialId(id)) return null;
  const db = getEmulatorFirestore();
  const [opportunity, publication] = await db.getAll(db.collection("opportunities").doc(id), db.collection("webPublications").doc(id));
  return editorialRecord(id, opportunity.data(), publication.data());
}

function listingFields(id: string, form: URLSearchParams) {
  const read = (field: string) => form.get(field)?.trim();
  return toPublicOpportunity(
    {
      id, ownerUid: editorialOwner, published: true, title: read("title"), description: read("description"),
      organisationName: read("organisationName"), type: read("type"), deadline: read("deadline"), applicationUrl: read("applicationUrl"),
    },
    { id, status: "approved", sourceName: read("sourceName"), sourceUrl: read("sourceUrl") },
  );
}

export async function mutateListing(token: string | undefined, form: URLSearchParams) {
  const action = form.get("action");
  const db = getEmulatorFirestore();
  const id = action === "create" ? db.collection("opportunities").doc().id : form.get("id") ?? "";

  return db.runTransaction(async (tx) => {
    const uid = await verifyEditor(token, (ref) => tx.get(ref));
    if (!uid) return { status: 403 } as const;
    if (!isEditorialId(id) || (action !== "create" && action !== "edit" && action !== "publish" && action !== "withdraw")) {
      return { status: 400 } as const;
    }

    if (action === "withdraw" && form.get("confirm") !== "withdraw") return { status: 400 } as const;

    const opportunity = db.collection("opportunities").doc(id);
    const publication = db.collection("webPublications").doc(id);
    const audit = db.collection("webEditorialAudit").doc();
    let previous: EditorialListing | null = null;
    if (action !== "create") {
      const [current, metadata] = await tx.getAll(opportunity, publication);
      previous = editorialRecord(id, current.data(), metadata.data());
      if (!previous) return { status: 404 } as const;
      if (action === "withdraw" && previous.status !== "approved") return { status: 400 } as const;
    }

    const fields = action === "create" || action === "edit" ? listingFields(id, form) : previous?.fields;
    if (!fields) return { status: 400 } as const;

    const status: EditorialStatus = action === "publish" ? "approved" : action === "withdraw" ? "withdrawn" : previous?.status ?? "draft";
    const canonical = {
      title: fields.title, description: fields.description, organisationName: fields.organisationName,
      ownerUid: editorialOwner, type: fields.type, deadline: Timestamp.fromDate(new Date(fields.deadline + "T00:00:00Z")),
      applicationUrl: fields.applicationUrl, published: status === "approved",
    };
    const metadata = { status, sourceName: fields.sourceName, sourceUrl: fields.sourceUrl };
    if (action === "create") {
      tx.create(opportunity, canonical);
      tx.create(publication, metadata);
    } else {
      tx.update(opportunity, canonical);
      tx.update(publication, metadata);
    }
    tx.create(audit, { opportunityId: id, editorUid: uid, action, at: FieldValue.serverTimestamp() });
    return { status: 303, id } as const;
  });
}
