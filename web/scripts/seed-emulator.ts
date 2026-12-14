import { connectSeedFirestore, seedEmulator } from "./emulator-data.ts";

const db = connectSeedFirestore();
try {
  await seedEmulator(db);
  console.log("Seeded six fictional opportunities in the Yarpoe Firestore emulator.");
} finally {
  await db.terminate();
}
