import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { test, type TestContext } from "node:test";
import { connectSeedFirestore, seedEmulator } from "../../scripts/emulator-data.ts";

async function startSite(t: TestContext, host = process.env.FIRESTORE_EMULATOR_HOST) {
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "0"], {
    env: { ...process.env, FIRESTORE_EMULATOR_HOST: host, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const closed = once(child, "close");
  t.after(async () => {
    child.kill();
    await closed;
  });

  const lines = createInterface({ input: child.stdout });
  let base: string | undefined;
  for await (const line of lines) {
    base ??= line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    if (base && line.includes("Ready")) return base;
  }
  throw new Error("Next.js production server did not become ready.");
}

async function page(base: string, path: string, status = 200) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(12000) });
  assert.equal(response.status, status, path);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const html = await response.text();
  assert.match(html, /noindex/);
  assert.doesNotMatch(html, /private-demo-owner|private-demo-editor|reviewedBy|ownerUid/);
  return html;
}

test("emulator listings enforce visibility across real website requests", { timeout: 45000 }, async (t) => {
  const db = connectSeedFirestore();
  t.after(() => db.terminate());
  await seedEmulator(db);
  const base = await startSite(t);

  assert.match(await page(base, "/"), /Juniper Coding Internship/);
  const catalogue = await page(base, "/opportunities");
  assert.ok(catalogue.includes("Juniper Coding Internship") && catalogue.includes("Past Community Fellowship"));
  assert.ok(catalogue.indexOf("Juniper Coding Internship") < catalogue.indexOf("Past Community Fellowship"));
  assert.doesNotMatch(catalogue, /Private Draft Internship|Unapproved Training Scholarship|Withdrawn Archive Fellowship|Malformed Workshop Record/);
  const filtered = await page(base, "/opportunities?q=juniper+coding&category=internship");
  assert.match(filtered, /Juniper Coding Internship/);
  assert.doesNotMatch(filtered, /Past Community Fellowship/);

  const active = await page(base, "/opportunities/demo-active");
  assert.match(active, /href="https:\/\/example.org\/apply\/demo-active"/);
  assert.match(active, /href="https:\/\/example.org\/source\/demo-active"/);
  assert.match(active, /<time dateTime="\d{4}-\d{2}-\d{2}"/i);

  const expired = await page(base, "/opportunities/demo-expired");
  assert.match(expired, /Applications are closed/);
  assert.doesNotMatch(expired, /example.org\/apply\/demo-expired/);

  for (const id of ["demo-draft", "demo-unapproved", "demo-withdrawn", "demo-malformed", "missing", "invalid%2Fid"]) {
    assert.match(await page(base, `/opportunities/${id}`, 404), /Page unavailable/);
  }

  await db.collection("webPublications").doc("demo-active").update({ status: "withdrawn" });
  assert.doesNotMatch(await page(base, "/opportunities"), /Juniper Coding Internship/);
  assert.doesNotMatch(await page(base, "/"), /Juniper Coding Internship/);
  await page(base, "/opportunities/demo-active", 404);
});

test("an unreachable database returns an availability message without fixtures", { timeout: 45000 }, async (t) => {
  const offline = createServer((_, response) => response.writeHead(503).end());
  offline.listen(0, "127.0.0.1");
  await once(offline, "listening");
  t.after(() => { offline.close(); offline.closeAllConnections(); });
  const address = offline.address();
  assert.ok(address && typeof address !== "string");

  const base = await startSite(t, `127.0.0.1:${address.port}`);
  for (const path of ["/opportunities", "/opportunities/demo-active"]) {
    const html = await page(base, path);
    assert.match(html, /Opportunities are temporarily unavailable/);
    assert.doesNotMatch(html, /Community Archive Internship|Juniper Coding Internship|UNAVAILABLE|127\.0\.0\.1/);
  }
});
