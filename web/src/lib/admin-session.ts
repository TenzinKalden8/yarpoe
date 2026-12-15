import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { Timestamp, type Transaction } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { credentialsCurrent } from "./admin-credential-time";
import { sessionCookie, sessionSeconds } from "./admin-policy";
import { requireEmulatorConfig } from "./deployment-config.mjs";
import { getEmulatorAuth, getEmulatorFirestore } from "./firebase-admin";

export function adminEnabled() {
  try {
    requireEmulatorConfig(process.env);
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

function authErrorIsDenial(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && [
    "auth/user-not-found", "auth/user-disabled", "auth/id-token-revoked",
    "auth/id-token-expired", "auth/invalid-id-token", "auth/invalid-argument",
  ].some((code) => code === error.code);
}

async function accountCurrent(uid: string, authSeconds: number) {
  try {
    const user = await getEmulatorAuth().getUser(uid);
    return !user.disabled && credentialsCurrent(authSeconds, user.tokensValidAfterTime);
  } catch (error) {
    if (authErrorIsDenial(error)) return false;
    throw error;
  }
}

export async function checkEditorAccount(token?: string) {
  const ref = sessionDocument(token);
  if (!ref) return null;
  const snapshot = await ref.get();
  const session = snapshot.data();
  if (!session || !snapshot.updateTime ||
      typeof session.uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(session.uid) ||
      !(session.roleVersion instanceof Timestamp) || !(session.authTime instanceof Timestamp) ||
      !(session.createdAt instanceof Timestamp) || !(session.expiresAt instanceof Timestamp) ||
      session.authTime.nanoseconds !== 0 || session.authTime.toMillis() > session.createdAt.toMillis() ||
      session.createdAt.toMillis() > Date.now() ||
      session.expiresAt.toMillis() !== session.createdAt.toMillis() + sessionSeconds * 1000 ||
      session.expiresAt.toMillis() <= Date.now()) return null;

  if (!await accountCurrent(session.uid, session.authTime.seconds)) {
    await ref.delete();
    return null;
  }
  return {
    uid: session.uid as string, ref, updateTime: snapshot.updateTime,
    roleVersion: session.roleVersion, expiresAt: session.expiresAt,
  };
}

export async function verifyEditor(tx: Transaction, session: NonNullable<Awaited<ReturnType<typeof checkEditorAccount>>>) {
  const roleRef = getEmulatorFirestore().collection("webEditors").doc(session.uid);
  const [current, role] = await tx.getAll(session.ref, roleRef);
  return current.updateTime?.isEqual(session.updateTime) &&
    role.get("active") === true && role.updateTime?.isEqual(session.roleVersion) &&
    session.expiresAt.toMillis() > Date.now();
}

export async function readAsEditor<T>(read: (tx: Transaction) => Promise<T>) {
  let result;
  try {
    const session = await checkEditorAccount((await cookies()).get(sessionCookie)?.value);
    if (session) {
      result = await getEmulatorFirestore().runTransaction(async (tx) => {
        if (await verifyEditor(tx, session)) return { value: await read(tx) };
      }, { readOnly: true });
    }
  } catch {
    redirect("/admin/login?unavailable=1");
  }
  if (!result) redirect("/admin/login");
  return result.value;
}

export async function startEditorSession(email: string, password: string, oldToken?: string) {
  const { authHost } = requireEmulatorConfig(process.env);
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
  if (!response.ok) {
    if (response.status === 400) return null;
    throw new Error("Authentication service unavailable");
  }

  const { idToken } = await response.json();
  if (typeof idToken !== "string") throw new Error("Missing authentication response");
  let identity;
  try {
    identity = await getEmulatorAuth().verifyIdToken(idToken, true);
  } catch (error) {
    if (authErrorIsDenial(error)) return null;
    throw error;
  }
  const { uid, auth_time: authSeconds } = identity;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid) || !await accountCurrent(uid, authSeconds)) return null;

  const db = getEmulatorFirestore();
  const token = randomBytes(32).toString("hex");
  const ref = sessionDocument(token);
  if (!ref) return null;
  const oldRef = sessionDocument(oldToken);

  return db.runTransaction(async (tx) => {
    const role = await tx.get(db.collection("webEditors").doc(uid));
    if (role.get("active") !== true || !role.updateTime) return null;
    const createdAt = Timestamp.now();
    tx.create(ref, {
      uid, roleVersion: role.updateTime, authTime: new Timestamp(authSeconds, 0),
      createdAt, expiresAt: Timestamp.fromMillis(createdAt.toMillis() + sessionSeconds * 1000),
    });
    if (oldRef) tx.delete(oldRef);
    return token;
  });
}

export async function endEditorSession(token?: string) {
  await sessionDocument(token)?.delete();
}
