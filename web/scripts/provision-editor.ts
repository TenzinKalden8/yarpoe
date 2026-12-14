import { getAuth } from "firebase-admin/auth";
import { requireAuthEmulatorConfig } from "../src/lib/emulator-config.ts";
import { connectSeedFirestore } from "./emulator-data.ts";

async function provision() {
  requireAuthEmulatorConfig(process.env);
  const email = process.env.YARPOE_EDITOR_EMAIL?.trim();
  const password = process.env.YARPOE_EDITOR_PASSWORD;
  if (!email || !password || password.length < 12 || password.length > 1024) {
    throw new Error("Provide an editor email and a password of at least 12 characters.");
  }

  const db = connectSeedFirestore();
  const auth = getAuth();
  try {
    const user = await auth.createUser({ email, password });
    try {
      await db.collection("webEditors").doc(user.uid).create({ active: true });
    } catch (error) {
      await auth.deleteUser(user.uid);
      throw error;
    }
    console.log("Local emulator editor created.");
  } finally {
    await db.terminate();
  }
}

try {
  await provision();
} catch {
  console.error("Could not provision a new local editor. Check emulator settings, email, password length, and whether the account already exists.");
  process.exitCode = 1;
}
