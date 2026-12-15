import assert from "node:assert/strict";
import { test } from "node:test";
import { credentialsCurrent } from "../src/lib/admin-credential-time.ts";

test("credential revocation rejects earlier and same-second authentication", () => {
  const cutoff = "2026-12-15T12:00:00.500Z";
  const second = Math.floor(Date.parse(cutoff) / 1000);
  assert.equal(credentialsCurrent(second - 1, cutoff), false);
  assert.equal(credentialsCurrent(second, cutoff), false);
  assert.equal(credentialsCurrent(second + 1, cutoff), true);
  assert.equal(credentialsCurrent(second + 1, undefined), false);
  assert.equal(credentialsCurrent(second + 1, "invalid"), false);
  assert.equal(credentialsCurrent(second + 0.5, cutoff), false);
});
