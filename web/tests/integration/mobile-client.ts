import assert from "node:assert/strict";

type Value = { stringValue: string } | { booleanValue: boolean } | { timestampValue: string };
export type Fields = Record<string, Value>;
type Document = { name: string; fields: Fields };

export function mobileClient(host: string, projectId: string, token?: string) {
  const base = `http://${host}/v1/projects/${projectId}/databases/(default)/documents`;
  async function request(path: string, status: number, method = "GET", body?: object) {
    const headers = new Headers({ "content-type": "application/json" });
    if (token) headers.set("authorization", `Bearer ${token}`);
    const response = await fetch(base + path, {
      method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    });
    assert.equal(response.status, status, `${method} ${path}`);
    return response;
  }
  return {
    get: (path: string, status: number) => request(`/${path}`, status),
    write: (path: string, fields: Fields, status: number) => request(`/${path}`, status, "PATCH", { fields }),
    async query(field: string, value: Value, status = 200): Promise<Document[]> {
      const response = await request(":runQuery", status, "POST", {
        structuredQuery: {
          from: [{ collectionId: "opportunities" }],
          where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value } },
        },
      });
      if (status !== 200) return [];
      const rows: { document?: Document }[] = await response.json();
      return rows.flatMap(({ document }) => document ? [document] : []);
    },
  };
}

export async function mobileToken(authHost: string, email: string, password: string, signUp = false): Promise<string> {
  const action = signUp ? "signUp" : "signInWithPassword";
  const response = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:${action}?key=demo-key`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }), signal: AbortSignal.timeout(10_000),
  });
  assert.equal(response.status, 200);
  const { idToken } = await response.json();
  assert.equal(typeof idToken, "string");
  return idToken;
}
