import { initializeApp } from "firebase-admin/app";
import { initializeFirestore, Timestamp, type Firestore } from "firebase-admin/firestore";
import { requireEmulatorConfig } from "../src/lib/deployment-config.mjs";

export function connectSeedFirestore() {
  const { projectId } = requireEmulatorConfig(process.env);
  return initializeFirestore(initializeApp({ projectId }), { preferRest: false });
}

export async function seedEmulator(db: Firestore) {
  const now = new Date();
  const upcoming = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 30));
  const deadline = Timestamp.fromDate(upcoming);
  const records = [
    { id: "demo-active", title: "Juniper Coding Internship", type: "internship" },
    { id: "demo-draft", title: "Private Draft Internship", published: false },
    { id: "demo-unapproved", title: "Unapproved Training Scholarship", status: null },
    { id: "demo-withdrawn", title: "Withdrawn Archive Fellowship", status: "withdrawn" },
    { id: "demo-malformed", title: "Malformed Workshop Record", deadline: "not-a-timestamp" },
    { id: "demo-expired", title: "Past Community Fellowship", type: "fellowship", deadline: Timestamp.fromDate(new Date("2020-08-01T00:00:00Z")) },
  ];
  const batch = db.batch();

  for (const { id, status = "approved", ...fields } of records) {
    batch.set(db.collection("opportunities").doc(id), {
      description: "Synthetic listing for the Yarpoe local development emulator.",
      organisationName: "Juniper Demo Collective",
      ownerUid: "private-demo-owner",
      type: "scholarship",
      deadline,
      applicationUrl: `https://example.org/apply/${id}`,
      published: true,
      ...fields,
    });

    const publication = db.collection("webPublications").doc(id);
    if (status === null) {
      batch.delete(publication);
    } else {
      batch.set(publication, {
        status,
        sourceName: "Juniper Demo Bulletin",
        sourceUrl: `https://example.org/source/${id}`,
        reviewedBy: "private-demo-editor",
      });
    }
  }
  await batch.commit();
}
