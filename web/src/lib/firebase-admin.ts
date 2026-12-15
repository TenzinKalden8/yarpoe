import "server-only";
import { getAuth } from "firebase-admin/auth";
import { getApps, initializeApp } from "firebase-admin/app";
import { initializeFirestore, type Firestore } from "firebase-admin/firestore";
import { requireEmulatorConfig } from "./deployment-config.mjs";

let connection: { host: string; db: Firestore } | undefined;

export function getEmulatorFirestore() {
  const { host } = requireEmulatorConfig(process.env);
  if (connection?.host === host) return connection.db;

  const app = emulatorApp();
  const db = initializeFirestore(app, { preferRest: false });
  connection = { host, db };
  return db;
}

function emulatorApp() {
  const { projectId, host } = requireEmulatorConfig(process.env);
  const name = `yarpoe-web-${host}`;
  return getApps().find((candidate) => candidate.name === name) ?? initializeApp({ projectId }, name);
}

export function getEmulatorAuth() {
  return getAuth(emulatorApp());
}
