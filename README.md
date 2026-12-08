# Yarpoe

Yarpoe is an Android internship-assessment project. Opportunity seekers discover internships, full-time jobs, scholarships and fellowships. Administrator-approved organisations create, edit, publish and withdraw their own listings.

## Install the live Android assessment build

The standalone release APK connects to Firebase Authentication and Cloud Firestore over the internet. Install the APK supplied privately by the project owner on an Android phone; no Flutter SDK, USB connection, ADB or local emulator is required. Dedicated reviewer accounts are supplied privately. New registrations start as seekers until an administrator approves an organisation.

The owner deployed the Firestore rules and manually verified cloud registration and sign-in, organisation approval, opportunity creation, publication, discovery, search/filtering, editing, withdrawal and external link opening on a physical Android device without USB. These are owner-reported manual results, not cloud CI tests.

See the [live backend setup and release build instructions](mobile/README.md#live-firebase-assessment-deployment). This is an assessment deployment, not a public production launch.

## Try the Android demo locally

Install Flutter 3.44.6 (Dart 3.12.2), an Android SDK and device or Android virtual device, Java 21, Python 3, Node 22 and Firebase CLI 15.23.0. For the local demo, use the disposable Firebase project `demo-yarpoe`. No Firebase login or production credentials are needed.

From the repository root, start the backend:

```sh
cd mobile
flutter pub get --enforce-lockfile
firebase emulators:start --only auth,firestore --project demo-yarpoe
```

Start an Android virtual device. In another terminal, from `mobile/`, run:

```sh
flutter devices
flutter run -d <android-device-id> --dart-define=USE_FIREBASE_EMULATORS=true
```

Register an account and browse **Discover opportunities**. Register a second account and copy its UID from Authentication in the local Emulator Suite UI. In Firestore, create `organisations/{uid}` with a string field `name`. That account now sees **My opportunities**. Save a draft, publish it, then use the seeker account to search, filter and open its details. Unpublish it and confirm it disappears. Expired listings display their deadline and remain visible until withdrawn. [Full three-account walkthrough and USB-device setup](mobile/README.md)

The project owner completed a physical Android demonstration. The confirmed checks are listed in the [mobile verification notes](mobile/README.md#physical-android-verification).

## Architecture and data

```mermaid
flowchart TD
  UI[Flutter Material app] --> Gate[Authentication gate]
  Gate --> Auth[Firebase Auth supplies UID]
  Gate --> Approval[Firestore approval document]
  Approval --> Seeker[Seeker discovery]
  Approval --> Owner[Organisation dashboard]
  Seeker --> Repo[Opportunity repository]
  Owner --> Repo
  Repo --> Rules[Firestore enforces access rules]
  Rules --> Listings[Opportunity documents]
```

| Firestore path | Contents and access |
|---|---|
| `organisations/{uid}` | Trusted organisation name. Administrators manage approvals. Each signed-in client can read its own approval document. |
| `opportunities/{id}` | Title, description, trusted organisation name, owner UID, type, deadline, published flag and optional HTTPS application URL. Signed-in users can read published listings. Approved owners can read their own drafts and create or update their own listings. |

The app verifies the role with the server and discards the old workspace when the account or approval changes. Cached snapshots and pending local writes cannot grant access. Firestore rules independently verify ownership, current approval, name, allowed fields and field values on writes. Authentication uses Firebase email/password sessions. Client Firebase configuration identifies the app. Private administrative credentials belong outside the repository. Public production distribution remains a separate administrator decision. [Firestore rules](mobile/firestore.rules)

## Verify a change

From `mobile/`, stop any interactive Firebase emulators before running `emulators:exec`.

```sh
flutter analyze --no-pub
flutter test --no-pub
firebase emulators:exec --only auth,firestore --project demo-yarpoe 'python3 -m unittest discover -s test_rules -p "*.py" -v'
flutter build apk --debug --no-pub --dart-define=USE_FIREBASE_EMULATORS=true
```

The debug APK is written to `mobile/build/app/outputs/flutter-apk/app-debug.apk`. With an Android virtual device running, the device integration test can be launched against fresh local emulators:

```sh
firebase emulators:exec --only auth,firestore --project demo-yarpoe 'flutter test integration_test/android_demo_test.dart -d <android-device-id> --dart-define=USE_FIREBASE_EMULATORS=true'
```

Replace the device placeholder before running either Android command. The automated device scenario uses the Android virtual device's host alias `10.0.2.2`.

## Development workflow

Track a milestone in a GitHub issue, branch from synchronized `main`, commit related changes together and open a pull request linked to the issue. GitHub Actions runs analysis, Flutter tests and emulator permission tests for pull requests and pushes to `main`. This continuous integration check lets a reviewer see whether a change breaks the app or its access rules before merging. Device runs and APK builds are local checks. [CI workflow](.github/workflows/verify.yml)

## Scope and AI assistance

The MVP targets Android and requires connectivity for verified Firestore reads. Search filters the published results on the device and suits a small dataset. HTTPS validation checks link syntax, while the external website controls its content. One account represents one approved organisation.

Generative AI assisted with the initial audit, scope reduction, code changes, test cases and documentation. The project owner supplied the assessment goals and security constraints, reviewed the milestones and authorised merges. Test output and Git history record what was actually executed. There is no AI service in the running app.
