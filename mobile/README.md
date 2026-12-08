# Yarpoe for Android

Yarpoe uses Flutter, Firebase email/password authentication and Cloud Firestore. Approved organisations manage opportunities, and seekers browse published listings. The internship MVP defines the scope. The original product requirements document stays local.

## How the app decides what to show

Flutter's built-in MaterialApp navigator hosts one authentication gate. Signing in replaces the form with the user's landing screen. Signing out removes the landing screen from the widget tree, so pressing Back cannot reopen it.

Firebase Auth supplies the user ID. The app listens to the single Firestore document `organisations/{uid}`. A server-confirmed document grants the organisation view. A confirmed missing document gives the seeker view. Cached data, pending writes and read errors show a verification message with Retry and Sign out. Switching user IDs creates a fresh subscription. Adding or removing approval updates an open session.

An approval record contains a trusted string field `name` (1–120 characters). A missing or invalid name on an existing record prevents the dashboard from opening. Only a trusted administrator manages approval records. Each authenticated user can read their own approval.

## Listings and permissions

Each `opportunities/{id}` document has a title (1–120 characters), description (1–4000), organisationName, ownerUid, type, deadline (Firestore timestamp), published (boolean) and an optional applicationUrl (up to 2048 characters). The editor records calendar dates as UTC midnight. The document ID is assigned once per new draft. The four types are internship, full-time job, scholarship and fellowship.

Rules check approval on every write, keep the owner fixed and match the organisation name against the administrator's record. Editing changes listing fields. A separate action changes publication status. Clients cannot delete listings. Unpublish withdraws them. The organisation query filters by owner UID. The seeker query filters by published status. The feed and details require server-confirmed data, and an open detail screen observes withdrawal.

The app searches title and organisation name on the device, then applies the selected type. This suits a small assessment dataset. Results show the earliest deadlines first, including expired listings while they remain published. Application links use HTTPS with a domain name. Open application link hands a validated URL to an external app. This validates URL syntax and scheme. The destination controls its own content.

## Live Firebase assessment deployment

The configured Android cloud project is `yarpoe-259ab`. An authorised project administrator must enable Email/Password Authentication, create the default Cloud Firestore database in production mode and deploy the repository rules. From `mobile/`, using an authorised Firebase CLI session:

```sh
firebase deploy --only firestore:rules --project yarpoe-259ab
flutter build apk --release --dart-define=USE_FIREBASE_EMULATORS=false
```

The APK is generated at `build/app/outputs/flutter-apk/app-release.apk`. The existing Gradle configuration uses debug signing for this assessment release; configure dedicated release signing before public distribution. Install the APK on Android and use Wi-Fi or mobile data. No local emulator or USB connection is necessary.

Register test accounts in the live app. In the cloud Authentication console, copy the intended organisation account's UID, then create `organisations/{uid}` in Cloud Firestore with a non-empty string field `name` (maximum 120 characters). Leave seeker accounts without approval records. Local emulator accounts and cloud accounts are separate. Keep reviewer credentials, administrator credentials and emulator exports out of GitHub; share reviewer access privately.

### Cloud verification (8 December 2026)

The project owner reported successful Firestore rules deployment, a 51 MB release APK build, and manual physical-device checks of registration/sign-in, organisation approval, opportunity creation, publishing, seeker discovery, search/filtering, editing, unpublishing and external application link opening without USB. Dedicated reviewer accounts were created and sign-in verified. One earlier test account could not sign in and was deleted; its exact failure cause was not established. These are owner-reported results, separate from the local automated tests below.

## Android demo with local Firebase emulators

Install Flutter, the Android SDK, Firebase CLI, Python 3 and Java 21. Run the commands below from `mobile/`. Select the Java 21 installation for the Firebase CLI. On a Mac with Android Studio, its bundled Java runtime may be available at `/Applications/Android Studio.app/Contents/jbr/Contents/Home`.

In one terminal, start the local services and leave them running.

```sh
flutter pub get
firebase emulators:start --only auth,firestore --project demo-yarpoe
```

In a second terminal, start an Android virtual device, find its ID and launch the debug app.

```sh
flutter devices
flutter run -d <android-device-id> --dart-define=USE_FIREBASE_EMULATORS=true
```

For a USB-connected Android device, enable USB debugging and forward both ports. Use the connected device ID in place of the placeholder.

```sh
adb -s <android-device-id> reverse tcp:9099 tcp:9099
adb -s <android-device-id> reverse tcp:8080 tcp:8080
flutter run -d <android-device-id> --dart-define=USE_FIREBASE_EMULATORS=true --dart-define=EMULATOR_HOST=127.0.0.1
```

1. Register three disposable accounts, signing out between registrations. Use one for Organisation A, one for Organisation B and one for the seeker. Each initially sees **Discover opportunities**.
2. Open the local Emulator Suite UI printed by the CLI. In **Authentication**, copy the two organisation UIDs. In **Firestore**, create `organisations/{uid}` for each, with a string field `name` set to its distinct organisation name. Leave the seeker without a record.
3. Sign in as A. Select **Create opportunity**, enter a title, description, one of the four types, a deadline such as `2028-06-01` and an optional HTTPS link. **Save draft**. Edit the draft and save. Then select **Publish**.
4. Sign in as the seeker. Search for part of A's title, then for its organisation name. Select the correct type. Open the listing, inspect its description and deadline, and tap **Open application link**. Selecting another type should remove the match.
5. Sign in as B. **My opportunities** contains only B's listings. Create a separate B draft to demonstrate isolation. The emulator suite also submits forbidden cross-account writes directly to Firestore.
6. Sign back in as A and **Unpublish**. Return as the seeker and verify that A's listing has disappeared. To demonstrate live withdrawal, keep a seeker detail open on a second device connected to the same emulators while A unpublishes.
7. While signed in as A, remove A's approval record from the local emulator UI. The workspace switches to discovery. The rules tests verify that subsequent privileged writes are denied.

Emulator mode uses a separate Firebase app scoped to `demo-yarpoe` and requires a debug build. For a real Firebase project, email/password authentication must be enabled and the reviewed rules must be active before handling real accounts. Keep administrator credentials outside the app.

## Physical Android verification

The project owner manually confirmed registration, organisation approval, publishing, discovery, editing, unpublishing and approval revocation on a physical Android phone. An invalid organisation approval record correctly prevented role verification. Separate login, search, type filtering and external application link opening were outside the confirmed manual results.

The earlier automated Android virtual-device test timed out. The physical-device results above are user-reported.

## Verification

Stop the interactive emulators before starting the automated suite on the same ports.

```sh
flutter analyze --no-pub
flutter test --no-pub
firebase emulators:exec --only auth,firestore --project demo-yarpoe 'python3 -m unittest discover -s test_rules -p "*.py" -v'
flutter build apk --debug --no-pub --dart-define=USE_FIREBASE_EMULATORS=true
```

Opportunity tests cover search, type filters, draft exclusion, form validation, link removal, real calendar dates and withdrawal of an open listing. Emulator tests exercise publishing, discovery, edits, unpublishing, ownership protection and revocation with two approved organisations and a seeker.

Authentication widget tests use controlled auth and approval events to exercise validation, loading, failure, account switching, revocation and sign-out. The Python tests use local Firebase Auth sessions and Firestore REST calls to check email/password authentication and actual database permissions. The emulator-only administrator identity seeds an approved record. All client permission assertions use ordinary user sessions or an unauthenticated request.
