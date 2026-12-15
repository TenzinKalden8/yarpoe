# Candidate shared Firestore policy

The website CI loads the [candidate rules](../web/emulator/shared.firestore.rules) via the [headless emulator configuration](../web/emulator/firebase.shared.json) in `demo-yarpoe-web`. The mobile rules and the production Firebase configuration are separate. The regular web emulator still uses its deny-all client policy.

| Operation | Anonymous client | Signed-in seeker or unapproved user | Approved organisation | Authorized web editor via server |
| --- | --- | --- | --- | --- |
| Read canonical published listings | Denied | Allowed | Allowed | Website exposes eligible public fields |
| Read canonical drafts and withdrawn listings | Denied | Denied | Own records only | Editorial records only through admin routes |
| Create or update canonical listings | Denied | Denied | Own records only, with the existing field validation | Editorial records only through admin routes |
| Delete canonical listings | Denied | Denied | Denied | No editorial delete action |
| Read an organisation approval | Denied | Own approval only | Own approval only | No dashboard approval access |
| Read or write web approvals, editor roles, sessions, audit or other unmatched collections | Denied | Denied | Denied | Server operations as authorized by the app |

An organisation cannot create or change its approval. The reserved `yarpoe-web-editorial` identifier cannot qualify as an organisation even if a matching Auth account and approval are accidentally provisioned. Its published listings remain readable through the regular mobile catalogue. Production provisioning must also keep this identifier out of Auth and organisation records.

The Admin SDK bypasses client rules. The web server still verifies editor sessions and ownership for editorial actions. Its transaction writes the canonical listing, web publication state and audit entry together. Publishing sets canonical `published: true` and the web companion to approved. Withdrawing sets canonical `published: false` and the companion to withdrawn. The website still applies its public eligibility checks and field allowlist. An organisation listing can appear on mobile without a web companion.

Canonical documents use the existing Flutter fields, categories, boolean publication state, and Firestore Timestamp at UTC midnight for date-only editorial deadlines. Signed-in mobile users receive the entire published canonical document. Keep source approval, editor UIDs, session data and audit metadata in separate collections. See the [data contract](web-data-contract.md).

## Local verification

Use Node 22, Java 21 and Firebase CLI 15.23.0. Follow the [website integration commands](../web/README.md#verification) to build and run the isolated end-to-end suite. It uses Firebase Auth emulator ID tokens and Firestore REST requests with the same published filter and owner filter as Flutter. The public web routes, editorial mutations and mobile-equivalent reads use the same database. An authenticated Firestore response is compared to the exact shared JSON fixture consumed by Flutter.

From `mobile/`, run the existing Flutter suite and the cross-platform parser test:

```sh
flutter pub get --enforce-lockfile
flutter test --no-pub
flutter test --no-pub ../tests/shared-firestore/editorial_model_test.dart
```

Run the existing mobile rules suite in its own demo project from `mobile/`, with ports 8080 and 9099 available:

```sh
firebase emulators:exec --only auth,firestore --project demo-yarpoe \
  'python3 -m unittest discover -s test_rules -p "*.py" -v'
```

This verifies the candidate and the existing mobile policy in emulators. Production rules, IAM and data require separate verification. The Flutter contract test invokes the actual model with a snapshot adapter. The end-to-end rules test uses authenticated REST calls with Flutter-equivalent query predicates.
