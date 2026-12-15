# Yarpoe website

The web app runs independently of Android. Use Node.js 22.17.1 or a later Node 22 patch. Emulator work also needs Java 21 and Firebase CLI 15.23.0. Both data modes use fictional listings, and all pages retain `noindex`.

## Fixture preview

From the repository root:

```sh
cd web
npm ci
cp -n .env.example .env.local
npm run dev -- --hostname 127.0.0.1
```

Open [127.0.0.1:3000](http://127.0.0.1:3000). If you already have a `.env.local`, update it with the example settings instead of overwriting it.

## Firestore emulator preview

From `web/`, start the dedicated Authentication and Firestore emulators in one terminal:

```sh
firebase emulators:start --only auth,firestore --project demo-yarpoe-web --config emulator/firebase.json
```

The local Emulator UI is at [127.0.0.1:4000](http://127.0.0.1:4000). The UI, Authentication and Firestore all bind to loopback.

From `web/` in a second terminal, seed the emulator and start the site:

```sh
export YARPOE_ENVIRONMENT=local
export YARPOE_DATA_SOURCE=emulator
export YARPOE_FIREBASE_PROJECT_ID=demo-yarpoe-web
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8787
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9199
npm run seed:emulator
npm run dev -- --hostname 127.0.0.1
```

For local website development, the same settings can go in an ignored `.env.local` based on [.env.example](.env.example). The seed script and integration tests use exported shell variables. Emulator mode requires the exact demo project and a `127.0.0.1` host with a valid port for both emulators. Remove any Firebase app configuration or service account overrides from the local environment. The checked-in emulator listens on port 8787. No Firebase login, service account key, or live project is involved.

## Deployment configuration

Both `YARPOE_ENVIRONMENT` and `YARPOE_DATA_SOURCE` are required. Use `local` with
`fixtures` or `emulator`. Fixture mode requires Firebase project and emulator
settings to be unset. Next.js validates settings before dev, build and start.
A local `npm run build` and `npm run start` use the same `local` environment
setting even though Next.js uses `NODE_ENV=production`.

Use `YARPOE_ENVIRONMENT=hosted` for every hosted environment, including previews.
Hosted builds and starts are blocked until a live connector is implemented.
Vercel and Cloud Run runtime signals also block copied local settings. Local
fixture mode has no admin access. All routes retain `noindex`.

## How public reads work

The Admin SDK runs on the server and bypasses Firestore Security Rules. Yarpoe therefore treats a listing as public only when the canonical opportunity is published and a valid matching web publication is approved. It converts Firestore Timestamps to UTC calendar dates and sends only the fields in the [public data contract](../docs/web-data-contract.md). The site checks expiry against the current date in India and hides application links after the deadline day.

Discovery queries at most 100 approved companion documents and batch-reads their canonical listings. Search runs over that bounded set. Direct detail URLs look up their own record and return HTTP 404 for unavailable listings. Each request reads current data, so withdrawal takes effect on subsequent requests. The homepage and catalogue show a generic availability message on timeouts or database failures. Details show the same message for a read failure and reserve 404 for records confirmed unavailable. The availability view currently returns HTTP 200. An emulator failure never switches the site to fixtures.

Firebase Admin is pinned in the lockfile. Its transitive `@firebase/database-types` dependency is pinned to the Node 22-compatible release used by the SDK’s other database dependency.

## Verification

From `web/`:

```sh
export YARPOE_ENVIRONMENT=local
export YARPOE_DATA_SOURCE=fixtures
npm run lint
npm run typecheck
npm test
npm run build
```

For the HTTP integration tests, stop any manually started emulator on port 8787 before running the isolated test suite. The tests seed synthetic data, start the built Next.js site, and withdraw a listing during the run.

```sh
YARPOE_ENVIRONMENT=local \
YARPOE_DATA_SOURCE=emulator \
YARPOE_FIREBASE_PROJECT_ID=demo-yarpoe-web \
FIRESTORE_EMULATOR_HOST=127.0.0.1:8787 \
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9199 \
firebase emulators:exec --only auth,firestore --project demo-yarpoe-web \
  --config emulator/firebase.shared.json 'env -u FIREBASE_CONFIG -u GOOGLE_APPLICATION_CREDENTIALS npm run test:integration'
```

The website CI uses the same emulator command with the pinned Firebase CLI and candidate shared rules. See the [shared Firestore policy](../docs/shared-firestore-security.md). The admin integration test provisions disposable users and exercises sign-in, editor authorization, listing changes, and direct client write denial.

## Local editor dashboard

With the same emulator variables exported in another terminal from `web/`,
provision a new editor with a fictional email and a password of at least 12 characters:

```sh
export YARPOE_EDITOR_EMAIL='editor@example.org'
printf 'Choose a local editor password: '
IFS= read -rs YARPOE_EDITOR_PASSWORD
printf '\n'
YARPOE_EDITOR_PASSWORD="$YARPOE_EDITOR_PASSWORD" npm run provision:editor
unset YARPOE_EDITOR_PASSWORD YARPOE_EDITOR_EMAIL
```

Open [127.0.0.1:3000/admin](http://127.0.0.1:3000/admin). Use the same host for the entire session. The provisioning command refuses to grant a role to an existing account. To revoke an editor in the local Emulator UI, set `webEditors/{uid}.active` to `false`. The next protected request rechecks that role. Clear old session records by restarting the disposable emulator.

Firebase verifies passwords against the local Authentication emulator. The server gives approved editors an eight-hour opaque session. The browser stores it in an HTTP-only, SameSite=Strict cookie scoped to `/admin`. Firestore stores only its hash as the session document key. Local HTTP uses a loopback-only exception to the Secure flag. POST forms require an exact loopback Origin match and form encoding. Logout deletes the stored session. The dashboard checks the live editor role on protected reads and inside each write transaction.

Editorial records use the reserved `yarpoe-web-editorial` owner ID. Never use that ID for an Auth user or an organisation approval. Editors cannot manage organisation-owned records. A Firestore transaction writes the opportunity, its publication state, and a server-only audit entry together. Public routes continue to apply the existing field allowlist. Fixture mode has no editor sign-in or mutations. Emulator administration is trusted local development access.

## Before public launch

- Replace the 100-publication discovery limit with paginated catalogue reads and search that covers eligible listings beyond the first batch.
- Return HTTP 503 when Firestore is unavailable. Keep the friendly error message and reserve HTTP 404 for listings confirmed unavailable.

### Hosted administration security requirements

- Use a separately approved production Firebase configuration and a least-privilege server identity. Keep the editor roles, session records, audit collection and reserved editorial owner out of client-write paths. Verify the deployed Firestore rules in staging.
- Require HTTPS and Secure session cookies. Configure an explicit trusted production origin for CSRF checks and verify the policy behind the hosting proxy.
- Require MFA for editors and rate-limit sign-in and mutation endpoints. Define incident procedures for disabling accounts, removing editor roles and invalidating existing sessions before regranting access.
- Automate expired-session cleanup and set retention and access controls for audit records. Monitor failed sign-ins and changes to editor access without logging passwords or session tokens.

## Editor suspension and restoration

Use the local emulator UI to set the editor's `webEditors/{uid}.active` field to
`false` first. Then disable the Firebase Auth account and revoke its refresh
tokens when suspending credentials. A change to the role document invalidates
every existing site session, including after role restoration or document
recreation. Restore the account first and set the role to active last. Ask the
editor to sign in again. Legacy sessions require a fresh login.

The server checks Firebase account status and the credential-validity timestamp
on protected requests. Authentication in the cutoff second is rejected to avoid
ambiguity. A freshly created or reset account may need to wait a second before
signing in. An Auth-only disable and re-enable can leave no changed credential
timestamp in the emulator. Use the role-first procedure even when re-enabling
immediately. Auth and Firestore cannot share a transaction. For publication,
Firestore orders role revocation and the write transaction by commit. A write
that commits first remains published and audited. Auth-only changes racing an
already checked request do not carry the same transactional guarantee.

### Authentication freshness before hosted sign-in

Session creation verifies the Firebase credential and reads the active role in
a Firestore transaction. If Firebase authenticates the editor before revocation
and the session transaction runs after restoration, current emulator sign-in
can attach that authentication to the newly restored role. Previously issued
sessions remain invalid because they carry an older role version.

Before enabling hosted sign-in, require fresh Firebase authentication with MFA
after the current role grant or restoration. Compare the verified Firebase
`auth_time` against the role's `updateTime` inside the session creation
transaction and reject same-second ties. A token refresh updates issuance time
without proving fresh authentication. Verify this ordering in staging.
