import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { getAuth } from "firebase-admin/auth";
import { Timestamp } from "firebase-admin/firestore";
import { createServer } from "node:http";
import { once } from "node:events";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { mobileClient, mobileToken, type Fields } from "./mobile-client.ts";
import { editorialOwner } from "../../src/lib/admin-policy.ts";
import { requireEmulatorConfig } from "../../src/lib/deployment-config.mjs";
import { connectSeedFirestore } from "../../scripts/emulator-data.ts";
import { startSite } from "./site.ts";
import { startAuthGate } from "./auth-gate.ts";

test("editorial lifecycle and mobile clients share one Firestore policy", { timeout: 120000 }, async (t) => {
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

  const createdCutoff = Date.parse((await auth.getUser(editor.uid)).tokensValidAfterTime!);
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, createdCutoff + 1050 - Date.now())));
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
  const approved = mobileClient(host, projectId, await mobileToken(authHost, member.email!, password));
  const seeker = mobileClient(host, projectId, await mobileToken(authHost, `seeker-${member.uid}@example.org`, password, true));
  const anonymous = mobileClient(host, projectId);
  const editorClient = mobileClient(host, projectId, await mobileToken(authHost, editor.email!, password));
  const reserved = await auth.createUser({ uid: editorialOwner, email: "reserved-owner@example.org", password });
  await db.collection("organisations").doc(reserved.uid).set({ name: draft.organisationName });
  const reservedClient = mobileClient(host, projectId, await mobileToken(authHost, reserved.email!, password));

  const editorialFields: Fields = JSON.parse(await readFile(
    new URL("../../../tests/shared-firestore/editorial-fields.json", import.meta.url), "utf8",
  ));
  const editorialPath = `opportunities/${id}`;
  const ownerFields = {
    ...editorialFields,
    ownerUid: { stringValue: member.uid },
    organisationName: { stringValue: "Approved Organisation" },
  };
  const ownedPath = `opportunities/${owned.id}`;
  const published = { booleanValue: true };
  const names = (docs: { name: string }[]) => docs.map(({ name }) => name.split("/").at(-1));
  async function assertMobileVisibility(visible: boolean) {
    const docs = await seeker.query("published", published);
    assert.equal(names(docs).includes(id), visible);
    return seeker.get(editorialPath, visible ? 200 : 403);
  }

  await assertMobileVisibility(false);
  await anonymous.query("published", published, 403);
  await anonymous.get(editorialPath, 403);
  await anonymous.write(ownedPath, ownerFields, 403);
  await seeker.write("opportunities/unapproved-create", ownerFields, 403);

  const second = await auth.createUser({ email: `second-${member.uid}@example.org`, password });
  const unapproved = mobileClient(host, projectId, await mobileToken(authHost, second.email!, password));
  const secondFields = { ...ownerFields, ownerUid: { stringValue: second.uid } };
  await unapproved.write("opportunities/second-listing", secondFields, 403);
  await db.collection("organisations").doc(second.uid).set({ name: "Approved Organisation" });
  await approved.write(ownedPath, { ...ownerFields, published: { booleanValue: false } }, 200);
  assert.ok(names(await approved.query("ownerUid", { stringValue: member.uid })).includes(owned.id));
  await approved.write(ownedPath, ownerFields, 200);
  assert.ok(names(await seeker.query("published", published)).includes(owned.id));
  await unapproved.write(ownedPath, secondFields, 403);
  await approved.write(ownedPath, { ...ownerFields, published: { booleanValue: false } }, 200);
  await approved.write("opportunities/forged-editorial", editorialFields, 403);
  await reservedClient.write("opportunities/reserved-owner", editorialFields, 403);
  await reservedClient.get(`organisations/${reserved.uid}`, 403);
  await approved.get(`organisations/${member.uid}`, 200);
  await seeker.get(`organisations/${member.uid}`, 403);
  await approved.write(`organisations/${member.uid}`, { name: { stringValue: "Self-approved" } }, 403);
  for (const client of [approved, reservedClient, editorClient]) {
    await client.write(editorialPath, editorialFields, 403);
  }

  const audit = (await db.collection("webEditorialAudit").where("opportunityId", "==", id).get()).docs[0];
  const digest = createHash("sha256").update(cookie.split("=")[1]).digest("hex");
  for (const document of [publication.path, role.path, `webEditorSessions/${digest}`, audit.ref.path]) {
    for (const client of [anonymous, seeker, approved, editorClient]) {
      await client.get(document, 403);
      await client.write(document, { active: { booleanValue: true } }, 403);
    }
  }
  // The approval record's existence must not grant this reserved Auth UID private owner reads.
  await reservedClient.get(editorialPath, 403);
  await reservedClient.query("ownerUid", { stringValue: editorialOwner }, 403);

  assert.match(await (await request(`${path}?preview=1`, 200, { cookie })).text(), /Editorial Internship/);
  await readPublic(id, 404);
  assert.doesNotMatch(await (await request("/opportunities", 200)).text(), /Editorial Internship/);
  await request("/admin/mutate", 303, { cookie, fields: { action: "publish", id } });
  await assertState("approved", "publish");
  const mobileRecord = await (await assertMobileVisibility(true)).json();
  assert.deepEqual(mobileRecord.fields, editorialFields);
  await anonymous.get(editorialPath, 403);
  assert.match(await (await request("/opportunities", 200)).text(), /Editorial Internship/);
  const publishedHtml = await readPublic(id, 200);
  assert.match(publishedHtml, /Editorial Internship/);
  assert.ok(!publishedHtml.includes(editor.uid) && !publishedHtml.includes(editorialOwner) && !publishedHtml.includes("editorUid"));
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
  await assertMobileVisibility(false);
  assert.doesNotMatch(await (await request("/opportunities", 200)).text(), /Updated Editorial Internship/);
  const afterWithdrawal = await (await request("/admin?notice=withdrawn", 200, { cookie })).text();
  assert.match(afterWithdrawal, /Opportunity withdrawn/);
  assert.match(afterWithdrawal, />Withdrawn<\/dt><dd[^>]*>1<\/dd>/);
  assert.match(afterWithdrawal, />Published<\/dt><dd[^>]*>0<\/dd>/);
  assert.doesNotMatch(await (await request(oldPublicPath, 404)).text(), /Updated Editorial Internship/);

  const newSession = async () => {
    const response = await login(editor.email!, password);
    const header = response.headers.get("set-cookie");
    assert.ok(header, "Fresh editor login issues a session");
    return header.split(";")[0];
  };
  const denySession = async (cookie: string) => {
    await request("/admin", 307, { cookie });
    await request(`${path}?preview=1`, 307, { cookie });
    await request("/admin/mutate", 403, { cookie, fields: { action: "publish", id } });
  };
  const other = await newSession();
  const auditQuery = db.collection("webEditorialAudit").where("opportunityId", "==", id);
  const [listingBefore, publicationBefore] = await db.getAll(canonical, publication);
  const auditData = async () => (await auditQuery.get()).docs.map((doc) => [doc.id, doc.data()]);
  const auditBefore = await auditData();

  const authGate = await startAuthGate(t, authHost);
  const gatedSite = await startSite(t, undefined, { FIREBASE_AUTH_EMULATOR_HOST: authGate.host });
  const lookup = authGate.pause("accounts:lookup");
  const racingPublish = fetch(gatedSite + "/admin/mutate", {
    method: "POST", headers: { origin: gatedSite, cookie }, redirect: "manual",
    body: new URLSearchParams({ action: "publish", id }), signal: AbortSignal.timeout(20_000),
  });
  try {
    // The mutation has loaded its session and is awaiting the Auth lookup.
    // Release that lookup only after both role changes have committed.
    await lookup.waitFor(racingPublish);
    await role.update({ active: false });
    await role.update({ active: true });
  } finally {
    lookup.release();
  }
  assert.equal((await racingPublish).status, 403);

  const [listingAfter, publicationAfter] = await db.getAll(canonical, publication);
  assert.equal(listingAfter.get("published"), false);
  assert.equal(publicationAfter.get("status"), "withdrawn");
  assert.deepEqual(listingAfter.data(), listingBefore.data());
  assert.deepEqual(publicationAfter.data(), publicationBefore.data());
  assert.ok(listingAfter.updateTime?.isEqual(listingBefore.updateTime!));
  assert.ok(publicationAfter.updateTime?.isEqual(publicationBefore.updateTime!));
  assert.deepEqual(await auditData(), auditBefore);
  await denySession(cookie);
  await denySession(other);

  const passwordCheck = authGate.pause("accounts:signInWithPassword");
  const racingLogin = fetch(gatedSite + "/admin/session", {
    method: "POST", headers: { origin: gatedSite }, redirect: "manual",
    body: new URLSearchParams({ action: "login", email: editor.email!, password }),
    signal: AbortSignal.timeout(20_000),
  });
  try {
    // Firebase has authenticated the credentials, but the site has yet to read the editor role.
    await passwordCheck.waitFor(racingLogin);
    await role.update({ active: false });
  } finally {
    passwordCheck.release();
  }
  const rejectedLogin = await racingLogin;
  assert.equal(rejectedLogin.status, 303);
  assert.match(rejectedLogin.headers.get("location") ?? "", /failed=1$/);
  assert.equal(rejectedLogin.headers.get("set-cookie"), null);
  await role.update({ active: true });
  const beforeRecreation = await newSession();
  await role.delete();
  await role.create({ active: true });
  await denySession(beforeRecreation);

  const sessionRef = (cookie: string) => db.collection("webEditorSessions").doc(
    createHash("sha256").update(cookie.split("=")[1]).digest("hex"),
  );
  const legacy = await newSession();
  await sessionRef(legacy).set({ uid: editor.uid, expiresAt: Date.now() + 10000 });
  await denySession(legacy);
  const malformed = await newSession();
  await sessionRef(malformed).update({ roleVersion: "invalid" });
  await denySession(malformed);
  const expired = await newSession();
  const expiration = Date.now() - 1000;
  await sessionRef(expired).update({
    authTime: Timestamp.fromMillis(Math.floor((expiration - 9 * 3600_000) / 1000) * 1000),
    createdAt: Timestamp.fromMillis(expiration - 8 * 3600_000), expiresAt: Timestamp.fromMillis(expiration),
  });
  await denySession(expired);

  const disabledSession = await newSession();
  await auth.updateUser(editor.uid, { disabled: true });
  await denySession(disabledSession);
  await auth.updateUser(editor.uid, { disabled: false });
  await denySession(disabledSession);

  const suspended = await newSession();
  // Role-first suspension remains effective even when nobody makes a request while suspended.
  await role.update({ active: false });
  await auth.updateUser(editor.uid, { disabled: true });
  await auth.updateUser(editor.uid, { disabled: false });
  await role.update({ active: true });
  await denySession(suspended);

  const revoked = await newSession();
  await auth.revokeRefreshTokens(editor.uid);
  await denySession(revoked);
  const validAfter = Date.parse((await auth.getUser(editor.uid)).tokensValidAfterTime!);
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, validAfter + 1050 - Date.now())));

  const previous = await newSession();
  const rotation = await request("/admin/session", 303, {
    cookie: previous, fields: { action: "login", email: editor.email!, password },
  });
  const fresh = rotation.headers.get("set-cookie")!.split(";")[0];
  await denySession(previous);
  await request("/admin", 200, { cookie: fresh });

  const offlineAuth = createServer((_, response) => response.writeHead(503).end());
  offlineAuth.listen(0, "127.0.0.1");
  await once(offlineAuth, "listening");
  t.after(() => { offlineAuth.close(); offlineAuth.closeAllConnections(); });
  const address = offlineAuth.address();
  assert.ok(address && typeof address === "object");
  const offlineSite = await startSite(t, undefined, { FIREBASE_AUTH_EMULATOR_HOST: `127.0.0.1:${address.port}` });
  const privatePage = await fetch(offlineSite + "/admin", { headers: { cookie: fresh }, redirect: "manual" });
  assert.equal(privatePage.status, 307);
  assert.match(privatePage.headers.get("location") ?? "", /unavailable=1/);
  const offlineLogin = await fetch(offlineSite + "/admin/session", {
    method: "POST", headers: { origin: offlineSite }, redirect: "manual",
    body: new URLSearchParams({ action: "login", email: editor.email!, password }),
  });
  assert.equal(offlineLogin.status, 503);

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
