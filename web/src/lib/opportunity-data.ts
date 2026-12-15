import "server-only";
import { Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { cache } from "react";
import { findPublicOpportunity, publicCatalogue } from "./discovery";
import { readDeploymentConfig } from "./deployment-config.mjs";
import { getEmulatorFirestore } from "./firebase-admin";
import { demonstrationListings } from "./fixtures";
import { toPublicOpportunity, type PublicOpportunity } from "./opportunity";

const catalogueLimit = 100;
const readTimeoutMs = 5000;

type DataResult<T> = { available: true; value: T } | { available: false };

async function read<T>(fixtures: () => T, emulator: () => Promise<T>): Promise<DataResult<T>> {
  const { mode } = readDeploymentConfig(process.env);
  if (mode === "fixtures") return { available: true, value: fixtures() };

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Opportunity read timed out.")), readTimeoutMs);
    });
    return { available: true, value: await Promise.race([emulator(), timeout]) };
  } catch {
    return { available: false };
  } finally {
    clearTimeout(timer);
  }
}

function withDocumentId(snapshot: DocumentSnapshot) {
  const data = snapshot.data();
  return data ? { ...data, id: snapshot.id } : undefined;
}

function normalizeOpportunity(snapshot: DocumentSnapshot) {
  const data = snapshot.data();
  if (!data || !(data.deadline instanceof Timestamp)) return undefined;

  const deadline = data.deadline.toDate();
  if (!Number.isFinite(deadline.getTime())) return undefined;
  return { ...data, id: snapshot.id, deadline: deadline.toISOString().slice(0, 10) };
}

function isDocumentId(id: string) {
  return id.length > 0 && Buffer.byteLength(id) <= 1500 &&
    !id.includes("/") && id !== "." && id !== ".." && !/^__.*__$/s.test(id);
}

export function listOpportunities(): Promise<DataResult<PublicOpportunity[]>> {
  return read(() => publicCatalogue(demonstrationListings), async () => {
    const db = getEmulatorFirestore();
    const publications = await db.collection("webPublications")
      .where("status", "==", "approved").limit(catalogueLimit).get();
    if (publications.empty) return [];

    const opportunities = await db.getAll(
      ...publications.docs.map((publication) => db.collection("opportunities").doc(publication.id)),
    );
    const byId = new Map(opportunities.map((opportunity) => [opportunity.id, opportunity]));
    return publicCatalogue(publications.docs.map((publication) => {
      const opportunity = byId.get(publication.id);
      return { opportunity: opportunity && normalizeOpportunity(opportunity), publication: withDocumentId(publication) };
    }));
  });
}

// React deduplicates this lookup within a render, including metadata. Each request reads fresh data.
export const getOpportunity = cache(async (id: string): Promise<DataResult<PublicOpportunity | null>> => {
  if (!isDocumentId(id)) return { available: true, value: null };

  return read(() => findPublicOpportunity(demonstrationListings, id) ?? null, async () => {
    const db = getEmulatorFirestore();
    const publication = await db.collection("webPublications").doc(id).get();
    const data = withDocumentId(publication);
    if (!data || publication.get("status") !== "approved") return null;

    const opportunity = await db.collection("opportunities").doc(id).get();
    return toPublicOpportunity(normalizeOpportunity(opportunity), data);
  });
});
