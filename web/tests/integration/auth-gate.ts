import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import type { TestContext } from "node:test";

// Forward real emulator responses and hold one successful response at a time.
export async function startAuthGate(t: TestContext, authHost: string) {
  let next: { action: string; reached: () => void; released: Promise<void> } | undefined;
  const server = createServer(async (request, response) => {
    try {
      const path = request.url ?? "/";
      const action = path.split("?")[0].split("/").at(-1);
      const gate = next?.action === action ? next : undefined;
      if (gate) next = undefined;

      const chunks: Buffer[] = [];
      for await (const chunk of request) chunks.push(chunk);
      const upstream = await fetch(`http://${authHost}${path}`, {
        method: request.method,
        headers: {
          "content-type": request.headers["content-type"] ?? "application/json",
          ...(request.headers.authorization ? { authorization: request.headers.authorization } : {}),
        },
        body: Buffer.concat(chunks),
        signal: AbortSignal.timeout(10_000),
      });
      const body = Buffer.from(await upstream.arrayBuffer());
      if (gate && upstream.ok) {
        gate.reached();
        await gate.released;
      }
      response.writeHead(upstream.status, { "content-type": "application/json" }).end(body);
    } catch {
      response.writeHead(503).end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => { server.close(); server.closeAllConnections(); });
  const address = server.address();
  assert.ok(address && typeof address === "object");

  return {
    host: `127.0.0.1:${address.port}`,
    pause(action: string) {
      assert.equal(next, undefined);
      const reached = Promise.withResolvers<void>();
      const released = Promise.withResolvers<void>();
      next = { action, reached: reached.resolve, released: released.promise };
      t.after(() => released.resolve());
      return {
        waitFor(request: Promise<Response>) {
          return Promise.race([
            reached.promise,
            request.then((result) => assert.fail(`Request completed with HTTP ${result.status} before the Auth gate`)),
          ]);
        },
        release: released.resolve,
      };
    },
  };
}
