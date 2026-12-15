import assert from "node:assert/strict";
import { test } from "node:test";
import { readDeploymentConfig, requireEmulatorConfig } from "../src/lib/deployment-config.mjs";

const local = { YARPOE_ENVIRONMENT: "local" };
const fixtures = { ...local, YARPOE_DATA_SOURCE: "fixtures" };
const emulator = {
  ...local,
  YARPOE_DATA_SOURCE: "emulator",
  YARPOE_FIREBASE_PROJECT_ID: "demo-yarpoe-web",
  FIRESTORE_EMULATOR_HOST: "127.0.0.1:8787",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9199",
};

test("both settings must be explicit, including for locally built production servers", () => {
  assert.throws(() => readDeploymentConfig({}), /YARPOE_ENVIRONMENT/);
  assert.throws(() => readDeploymentConfig(local), /YARPOE_DATA_SOURCE/);
  assert.throws(() => readDeploymentConfig({ YARPOE_DATA_SOURCE: "fixtures" }), /YARPOE_ENVIRONMENT/);
  assert.deepEqual(readDeploymentConfig({ ...fixtures, NODE_ENV: "production" }), { mode: "fixtures" });
  assert.throws(() => requireEmulatorConfig(fixtures), /requires Yarpoe's local emulator mode/);
});

test("emulator mode requires the demo project and both loopback hosts", () => {
  assert.deepEqual(requireEmulatorConfig(emulator), {
    mode: "emulator", projectId: "demo-yarpoe-web", host: "127.0.0.1:8787", authHost: "127.0.0.1:9199",
  });

  for (const overrides of [
    { YARPOE_FIREBASE_PROJECT_ID: undefined },
    { YARPOE_FIREBASE_PROJECT_ID: "another-project" },
    { GOOGLE_CLOUD_PROJECT: "another-project" },
    { FIRESTORE_EMULATOR_HOST: undefined },
    { FIRESTORE_EMULATOR_HOST: "https://127.0.0.1:8787" },
    { FIRESTORE_EMULATOR_HOST: "127.0.0.1:65536" },
    { FIREBASE_AUTH_EMULATOR_HOST: undefined },
    { FIREBASE_AUTH_EMULATOR_HOST: "192.0.2.3:9199" },
  ]) {
    assert.throws(() => requireEmulatorConfig({ ...emulator, ...overrides }), /demo-yarpoe-web and loopback/);
  }
});

test("conflicting local settings and hosted modes fail closed", () => {
  assert.throws(() => readDeploymentConfig({ ...emulator, ...fixtures }), /cannot be combined/);
  assert.throws(() => readDeploymentConfig({ ...emulator, GOOGLE_APPLICATION_CREDENTIALS: "/example/key.json" }), /credential/);
  assert.throws(() => readDeploymentConfig({ ...emulator, FIREBASE_CONFIG: "{}" }), /app configuration/);
  for (const env of [
    { ...fixtures, YARPOE_ENVIRONMENT: "hosted" },
    { ...emulator, YARPOE_ENVIRONMENT: "hosted" },
    { YARPOE_ENVIRONMENT: "hosted", YARPOE_DATA_SOURCE: "live" },
    { ...fixtures, VERCEL: "1" },
    { ...emulator, K_SERVICE: "example-service" },
  ]) {
    assert.throws(() => readDeploymentConfig(env), /Hosted Yarpoe is disabled/);
  }
  assert.throws(() => readDeploymentConfig({ ...local, YARPOE_DATA_SOURCE: "live" }), /YARPOE_DATA_SOURCE/);
});
