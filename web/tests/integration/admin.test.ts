import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { getAuth } from "firebase-admin/auth";
import { Timestamp } from "firebase-admin/firestore";
import { test } from "node:test";
import { editorialOwner } from "../../src/lib/admin-policy.ts";
import { requireEmulatorConfig } from "../../src/lib/deployment-config.mjs";
import { connectSeedFirestore } from "../../scripts/emulator-data.ts";
import { startSite } from "./site.ts";

test("editor session and editorial lifecycle are enforced by the server", { timeout: 60000 }, async (t) => {
  const { authHost, host, projectId } = requireEmulatorConfig(process.env);
  const db = connectSeedFirestore();
  t.after(() => db.terminate());
  const auth = getAuth();
  const password = randomBytes(24).toString("hex");
  const editor = await auth.createUser({ email: `editor-${randomBytes(5).toString("hex")}@example.org`, password });
  const member = await auth.createUser({ email: `member-${randomBytes(5).toString("hex")}@example.org`, password });
  const role = db.collection("webEditors").doc(editor.uid);
  await role.set({ active: true });
  await db.collection("organisations").doc(member.uid).set({ name: "Approved Organisation" });
  const owned = db.collection("opportunities").doc("organisation-owned-for-test");
  await owned.set({ title: "Organisation listing", ownerUid: member.uid, published: false });

  const base = await startSite(t);
  const draft = {
    action: "create", title: "Editorial Internship", description: "A fictional editorial listing.",
    organisationName: "Editorial Demo", type: "internship", deadline: "2099-05-20",
    applicationUrl: "https://example.org/editorial-apply", sourceName: "Editorial Source",
    sourceUrl: "https://example.org/editorial-source",
  };
  async function request(path: string, status: number, options: { fields?: Record<string, string>; cookie?: string; origin?: string } = {}) {
    const headers = new Headers();
    if (options.cookie) headers.set("cookie", options.cookie);
    if (options.fields) headers.set("origin", options.origin ?? base);
    const response = await fetch(base + path, {
      headers, method: options.fields ? "POST" : "GET", redirect: "manual",
      body: options.fields && new URLSearchParams(options.fields), signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, status, `${path}: ${await response.clone().text().then((text) => text.slice(0, 200))}`);
    return response;
  }
  const login = (email: string, secret: string, origin?: string) =>
    request("/admin/session", origin ? 403 : 303, { fields: { action: "login", email, password: secret }, origin });
  const readPublic = async (id: string, status: number) => (await request(`/opportunities/${id}`, status)).text();

  await request("/admin", 307);
  await request("/admin/listings/organisation-owned-for-test", 307);
  await request("/admin/mutate", 403, { fields: draft });
  await request("/admin", 307, { cookie: "yarpoe_editor_session=invalid" });
  for (const denied of [await login(editor.email!, password + "bad"), await login(member.email!, password)]) {
    assert.match(denied.headers.get("location") ?? "", /failed=1/);
    assert.equal(denied.headers.get("set-cookie"), null);
  }
  await login(editor.email!, password, "http://127.0.0.1:1");

  const signedIn = await login(editor.email!, password);
  const cookieHeader = signedIn.headers.get("set-cookie")!;
  assert.match(cookieHeader, /HttpOnly/i);
  assert.match(cookieHeader, /SameSite=Strict/i);
  assert.match(cookieHeader, /Path=\/admin/i);
  const cookie = cookieHeader.split(";")[0];

  assert.match(await (await request("/admin", 200, { cookie })).text(), /Manage opportunities/);
  await request("/admin/mutate", 403, { cookie, fields: draft, origin: "https://example.org" });
  await request("/admin/mutate", 400, { cookie, fields: { ...draft, deadline: "2027-02-29" } });
  await request("/admin/mutate", 400, { cookie, fields: { ...draft, sourceUrl: "http://example.org/source" } });
  await request("/admin/mutate", 404, { cookie, fields: { action: "publish", id: owned.id } });
  assert.equal((await owned.get()).get("published"), false);
  assert.equal((await db.collection("webEditorialAudit").get()).size, 0);

  const invalid = await request("/admin/mutate", 303, {
    cookie, fields: { ...draft, returnTo: "dashboard", deadline: "2027-02-29" },
  });
  assert.match(await (await request("/admin?notice=invalid", 200, { cookie })).text(), /Changes could not be saved/);
  assert.match(invalid.headers.get("location") ?? "", /notice=invalid$/);
  const saved = await request("/admin/mutate", 303, { cookie, fields: draft });
  const savedUrl = new URL(saved.headers.get("location")!);
  assert.equal(savedUrl.searchParams.get("notice"), "created");
  const path = savedUrl.pathname;
  const id = path.split("/").at(-1)!;
  const canonical = db.collection("opportunities").doc(id);
  const publication = db.collection("webPublications").doc(id);
  async function assertState(status: string, action: string) {
    const [item, web] = await db.getAll(canonical, publication);
    assert.equal(item.get("ownerUid"), editorialOwner);
    assert.equal(item.get("published"), status === "approved");
    assert.equal(web.get("status"), status);
    assert.deepEqual(Object.keys(item.data()!).sort(), [
      "applicationUrl", "deadline", "description", "organisationName", "ownerUid", "published", "title", "type",
    ]);
    const audit = (await db.collection("webEditorialAudit").where("opportunityId", "==", id).get()).docs;
    const entry = audit.find((doc) => doc.get("action") === action);
    assert.ok(entry && entry.get("editorUid") === editor.uid && entry.get("at") instanceof Timestamp);
  }

  await assertState("draft", "create");
  assert.match(await (await request(path + savedUrl.search, 200, { cookie })).text(), /Draft created/);
  const dashboard = await (await request("/admin", 200, { cookie })).text();
  assert.match(dashboard, />Total<\/dt><dd[^>]*>1<\/dd>/);
  assert.match(dashboard, />Draft<\/dt><dd[^>]*>1<\/dd>/);
  assert.match(dashboard, /aria-label="Edit Editorial Internship"/);
  assert.match(dashboard, /aria-label="Preview Editorial Internship"/);
  const signedOutPreview = await request(`${path}?preview=1`, 307);
  assert.match(signedOutPreview.headers.get("location") ?? "", /\/admin\/login$/);
  assert.doesNotMatch(await signedOutPreview.text(), /Editorial Internship|editorial-apply/);
  const memberSignIn = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: member.email, password, returnSecureToken: true }),
  });
  assert.equal(memberSignIn.status, 200);
  const { idToken } = await memberSignIn.json();
  for (const [document, fields] of [
    [`opportunities/${id}`, { published: { booleanValue: true } }],
    [`webEditors/${member.uid}`, { active: { booleanValue: true } }],
  ] as const) {
    const clientWrite = await fetch(`http://${host}/v1/projects/${projectId}/databases/(default)/documents/${document}`, {
      method: "PATCH", headers: { authorization: `Bearer ${idToken}`, "content-type": "application/json" },
      body: JSON.stringify({ fields }),
    });
    assert.equal(clientWrite.status, 403);
  }

  assert.match(await (await request(`${path}?preview=1`, 200, { cookie })).text(), /Editorial Internship/);
  await readPublic(id, 404);
  assert.doesNotMatch(await (await request("/opportunities", 200)).text(), /Editorial Internship/);
  await request("/admin/mutate", 303, { cookie, fields: { action: "publish", id } });
  await assertState("approved", "publish");
  const published = await readPublic(id, 200);
  assert.match(published, /Editorial Internship/);
  assert.ok(!published.includes(editor.uid) && !published.includes(editorialOwner) && !published.includes("editorUid"));
  await request("/admin/mutate", 303, { cookie, fields: { ...draft, action: "edit", id, title: "Updated Editorial Internship" } });
  await assertState("approved", "edit");
  assert.match(await readPublic(id, 200), /Updated Editorial Internship/);
  const oldPublicPath = `/opportunities/${id}`;
  const confirmPage = await (await request(`${path}?withdraw=1&from=dashboard`, 200, { cookie })).text();
  assert.match(confirmPage, /Confirm withdrawal/);
  await request("/admin/mutate", 400, { cookie, fields: { action: "withdraw", id } });
  await request(oldPublicPath, 200);
  const withdrawn = await request("/admin/mutate", 303, {
    cookie, fields: { action: "withdraw", id, confirm: "withdraw", returnTo: "dashboard" },
  });
  assert.match(withdrawn.headers.get("location") ?? "", /\/admin\?notice=withdrawn$/);
  await assertState("withdrawn", "withdraw");
  const afterWithdrawal = await (await request("/admin?notice=withdrawn", 200, { cookie })).text();
  assert.match(afterWithdrawal, /Opportunity withdrawn/);
  assert.match(afterWithdrawal, />Withdrawn<\/dt><dd[^>]*>1<\/dd>/);
  assert.match(afterWithdrawal, />Published<\/dt><dd[^>]*>0<\/dd>/);
  assert.doesNotMatch(await (await request(oldPublicPath, 404)).text(), /Updated Editorial Internship/);

  await role.update({ active: false });
  await request("/admin", 307, { cookie });
  await request("/admin/mutate", 403, { cookie, fields: { action: "publish", id } });
  await role.update({ active: true });

  const sessions = await db.collection("webEditorSessions").where("uid", "==", editor.uid).get();
  await sessions.docs[0].ref.update({ expiresAt: Date.now() - 1 });
  await request("/admin", 307, { cookie });
  await request("/admin/mutate", 403, { cookie, fields: draft });

  const fresh = (await login(editor.email!, password)).headers.get("set-cookie")!.split(";")[0];
  const loggedOut = await request("/admin/session", 303, { cookie: fresh, fields: { action: "logout" } });
  assert.match(loggedOut.headers.get("set-cookie") ?? "", /Max-Age=0/i);
  await request("/admin", 307, { cookie: fresh });
  await readPublic(id, 404);

  const fixtureBase = await startSite(t, undefined, {
    YARPOE_DATA_SOURCE: "fixtures",
    YARPOE_FIREBASE_PROJECT_ID: "",
    GCLOUD_PROJECT: "",
    GOOGLE_CLOUD_PROJECT: "",
    GCP_PROJECT: "",
    FIRESTORE_EMULATOR_HOST: "",
    FIREBASE_AUTH_EMULATOR_HOST: "",
  });
  const disabled = await fetch(fixtureBase + "/admin/mutate", {
    method: "POST", headers: { origin: fixtureBase, cookie: fresh }, body: new URLSearchParams(draft),
  });
  assert.equal(disabled.status, 404);
  assert.match(await (await fetch(fixtureBase + "/")).text(), /Community Archive Internship/);
});
