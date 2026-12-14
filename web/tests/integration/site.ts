import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import type { TestContext } from "node:test";

export async function startSite(t: TestContext, host = process.env.FIRESTORE_EMULATOR_HOST, overrides: Readonly<Record<string, string | undefined>> = {}) {
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "0"], {
    env: { ...process.env, FIRESTORE_EMULATOR_HOST: host, NEXT_TELEMETRY_DISABLED: "1", ...overrides },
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
