import assert from "node:assert/strict";
import { test } from "node:test";
import { isAdminPost } from "../src/lib/admin-policy.ts";
import { requireEmulatorConfig } from "../src/lib/deployment-config.mjs";

test("admin form requests require a matching loopback origin and form encoding", () => {
  const headers = new Headers({
    origin: "http://127.0.0.1:3000", host: "127.0.0.1:3000", "content-type": "application/x-www-form-urlencoded",
  });
  assert.equal(isAdminPost(headers), true);
  headers.set("origin", "http://127.0.0.1:4000");
  assert.equal(isAdminPost(headers), false);
  headers.delete("origin");
  assert.equal(isAdminPost(headers), false);
  headers.set("origin", "https://example.org");
  headers.set("host", "example.org");
  assert.equal(isAdminPost(headers), false);
});

test("Auth requires the demo project and both loopback emulator addresses", () => {
  const env = {
    YARPOE_ENVIRONMENT: "local", YARPOE_DATA_SOURCE: "emulator", YARPOE_FIREBASE_PROJECT_ID: "demo-yarpoe-web",
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:8787", FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9199",
  };
  assert.equal(requireEmulatorConfig(env).authHost, env.FIREBASE_AUTH_EMULATOR_HOST);
  for (const overrides of [
    { FIREBASE_AUTH_EMULATOR_HOST: undefined }, { FIREBASE_AUTH_EMULATOR_HOST: "localhost:9199" },
    { FIRESTORE_EMULATOR_HOST: undefined }, { YARPOE_DATA_SOURCE: "fixtures" },
  ]) {
    assert.throws(() => requireEmulatorConfig({ ...env, ...overrides }));
  }
});
