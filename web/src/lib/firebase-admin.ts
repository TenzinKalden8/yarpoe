import "server-only";
import { getApps, initializeApp } from "firebase-admin/app";
import { initializeFirestore, type Firestore } from "firebase-admin/firestore";
import { requireEmulatorConfig } from "./deployment-config.mjs";

let connection: { host: string; db: Firestore } | undefined;

export function getEmulatorFirestore() {
  const { projectId, host } = requireEmulatorConfig(process.env);
  if (connection?.host === host) return connection.db;

  const name = `yarpoe-web-${host}`;
  const app = getApps().find((candidate) => candidate.name === name) ?? initializeApp({ projectId }, name);
  const db = initializeFirestore(app, { preferRest: false });
  connection = { host, db };
  return db;
}
