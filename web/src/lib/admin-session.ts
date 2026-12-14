import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { DocumentReference, DocumentSnapshot } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionCookie, sessionSeconds } from "./admin-policy";
import { requireAuthEmulatorConfig } from "./emulator-config";
import { getEmulatorFirestore } from "./firebase-admin";

export function adminEnabled() {
  try {
    requireAuthEmulatorConfig(process.env);
    return true;
  } catch {
    return false;
  }
}

function sessionDocument(token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token) || !adminEnabled()) return null;
  const digest = createHash("sha256").update(token).digest("hex");
  return getEmulatorFirestore().collection("webEditorSessions").doc(digest);
}

export async function verifyEditor(
  token?: string,
  read: (ref: DocumentReference) => Promise<DocumentSnapshot> = (ref) => ref.get(),
) {
  const ref = sessionDocument(token);
  if (!ref) return null;

  const session = (await read(ref)).data();
  if (!session || typeof session.uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(session.uid) ||
      typeof session.expiresAt !== "number" || !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Date.now()) return null;

  const role = await read(getEmulatorFirestore().collection("webEditors").doc(session.uid));
  return role.get("active") === true ? session.uid : null;
}

export async function requireEditor() {
  let uid = null;
  try {
    uid = await verifyEditor((await cookies()).get(sessionCookie)?.value);
  } catch {
    // Fail closed if a protected read cannot confirm the session and role.
  }
  if (!uid) redirect("/admin/login");
  return uid;
}

export async function startEditorSession(email: string, password: string) {
  const { authHost } = requireAuthEmulatorConfig(process.env);
  if (!email || email.length > 254 || !password || password.length > 1024) return null;
  const response = await fetch(
    `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!response.ok) return null;

  // Identity comes from the emulator's password check, never from a browser-supplied UID or token.
  const { localId: uid } = await response.json();
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return null;
  const db = getEmulatorFirestore();
  const token = randomBytes(32).toString("hex");
  const ref = sessionDocument(token);
  if (!ref) return null;

  return db.runTransaction(async (tx) => {
    const role = await tx.get(db.collection("webEditors").doc(uid));
    if (role.get("active") !== true) return null;
    tx.create(ref, { uid, expiresAt: Date.now() + sessionSeconds * 1000 });
    return token;
  });
}

export async function endEditorSession(token?: string) {
  await sessionDocument(token)?.delete();
}
