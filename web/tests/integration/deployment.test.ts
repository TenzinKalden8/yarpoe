import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

test("a locally built Next.js server refuses invalid configurations before serving traffic", () => {
  for (const settings of [
    { YARPOE_ENVIRONMENT: "", YARPOE_DATA_SOURCE: "" },
    { YARPOE_ENVIRONMENT: "hosted", YARPOE_DATA_SOURCE: "fixtures" },
    { YARPOE_ENVIRONMENT: "hosted", YARPOE_DATA_SOURCE: "emulator" },
    { YARPOE_ENVIRONMENT: "hosted", YARPOE_DATA_SOURCE: "live" },
  ]) {
    const result = spawnSync(process.execPath, ["scripts/next-server.mjs", "start", "-H", "127.0.0.1", "-p", "0"], {
      env: { ...process.env, ...settings, NEXT_TELEMETRY_DISABLED: "1" },
      encoding: "utf8",
      timeout: 8_000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /YARPOE_ENVIRONMENT=local|Hosted Yarpoe is disabled/);
    assert.doesNotMatch(result.stdout, /Ready|Juniper Coding Internship/);
  }
});

test("emulator scripts refuse a non-demo project before reaching Firebase", () => {
  for (const script of ["seed-emulator.ts", "provision-editor.ts"]) {
    const result = spawnSync(process.execPath, ["--experimental-strip-types", `scripts/${script}`], {
      env: { ...process.env, YARPOE_FIREBASE_PROJECT_ID: "another-project" },
      encoding: "utf8",
      timeout: 8_000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /requires demo-yarpoe-web and loopback/);
  }
});
