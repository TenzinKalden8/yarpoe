# Yarpoe website

The web app runs independently of Android. Use Node.js 22.17.1 or a later Node 22 patch. Emulator work also needs Java 21 and Firebase CLI 15.23.0. Both data modes use fictional listings, and all pages retain `noindex`.

## Fixture preview

From the repository root:

```sh
cd web
npm ci
YARPOE_DATA_SOURCE=fixtures npm run dev
```

Open [localhost:3000](http://localhost:3000). Fixtures are also the default when the mode is unset.

## Firestore emulator preview

From `web/`, start a dedicated Firestore emulator in one terminal:

```sh
firebase emulators:start --only firestore --project demo-yarpoe-web --config emulator/firebase.json
```

The local Emulator UI is at [127.0.0.1:4000](http://127.0.0.1:4000). Both the UI and Firestore bind to loopback.

From `web/` in a second terminal, seed the emulator and start the site:

```sh
export YARPOE_DATA_SOURCE=emulator
export YARPOE_FIREBASE_PROJECT_ID=demo-yarpoe-web
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8787
npm run seed:emulator
npm run dev
```

For local website development, the same settings can go in an ignored `.env.local` based on [.env.example](.env.example). The seed script and integration tests use exported shell variables. Emulator mode requires the exact demo project and a `127.0.0.1` host with a valid port. The checked-in emulator listens on port 8787. No Firebase login, service account key, or live project is involved.

## How public reads work

The Admin SDK runs on the server and bypasses Firestore Security Rules. Yarpoe therefore treats a listing as public only when the canonical opportunity is published and a valid matching web publication is approved. It converts Firestore Timestamps to UTC calendar dates and sends only the fields in the [public data contract](../docs/web-data-contract.md). The site checks expiry against the current date in India and hides application links after the deadline day.

Discovery queries at most 100 approved companion documents and batch-reads their canonical listings. Search runs over that bounded set. Direct detail URLs look up their own record and return HTTP 404 for unavailable listings. Each request reads current data, so withdrawal takes effect on subsequent requests. The homepage and catalogue show a generic availability message on configuration errors, timeouts, or database failures. Details show the same message for a read failure and reserve 404 for records confirmed unavailable. The availability view currently returns HTTP 200. An emulator failure never switches the site to fixtures.

Firebase Admin is pinned in the lockfile. Its transitive `@firebase/database-types` dependency is pinned to the Node 22-compatible release used by the SDK’s other database dependency.

## Verification

From `web/`:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

For the HTTP integration tests, stop any manually started emulator on port 8787 before running the isolated test suite. The tests seed synthetic data, start the built Next.js site, and withdraw a listing during the run.

```sh
YARPOE_DATA_SOURCE=emulator \
YARPOE_FIREBASE_PROJECT_ID=demo-yarpoe-web \
FIRESTORE_EMULATOR_HOST=127.0.0.1:8787 \
firebase emulators:exec --only firestore --project demo-yarpoe-web \
  --config emulator/firebase.ci.json 'npm run test:integration'
```

The website CI uses the same emulator command with the pinned Firebase CLI. Authentication, management and live Firebase configuration are outside this milestone.

## Before public launch

- Replace the 100-publication discovery limit with paginated catalogue reads and search that covers eligible listings beyond the first batch.
- Return HTTP 503 when Firestore is unavailable. Keep the friendly error message and reserve HTTP 404 for listings confirmed unavailable.
