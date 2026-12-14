import assert from "node:assert/strict";
import { test } from "node:test";
import { requireEmulatorConfig } from "../src/lib/emulator-config.ts";

const env = {
  YARPOE_DATA_SOURCE: "emulator",
  YARPOE_FIREBASE_PROJECT_ID: "demo-yarpoe-web",
  FIRESTORE_EMULATOR_HOST: "127.0.0.1:8787",
};

test("emulator configuration fails closed without the exact demo project and loopback host", () => {
  assert.deepEqual(requireEmulatorConfig(env), { projectId: "demo-yarpoe-web", host: "127.0.0.1:8787" });
  for (const overrides of [
    { YARPOE_DATA_SOURCE: "fixtures" },
    { YARPOE_FIREBASE_PROJECT_ID: "another-project" },
    { FIRESTORE_EMULATOR_HOST: undefined },
    { FIRESTORE_EMULATOR_HOST: "https://127.0.0.1:8787" },
    { FIRESTORE_EMULATOR_HOST: "192.0.2.3:8787" },
    { FIRESTORE_EMULATOR_HOST: "127.0.0.1:99999" },
  ]) {
    assert.throws(() => requireEmulatorConfig({ ...env, ...overrides }));
  }
});
