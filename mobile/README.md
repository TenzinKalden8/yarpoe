# Yarpoe for Android

Yarpoe uses Flutter, Firebase email/password authentication and Cloud Firestore. This milestone signs users in and shows their account role. The internship MVP defines the scope. The original product requirements document stays local.

## How the app decides what to show

Flutter's built-in MaterialApp navigator hosts one authentication gate. Signing in replaces the form with the user's landing screen. Signing out removes the landing screen from the widget tree, so pressing Back cannot reopen it.

Firebase Auth supplies the user ID. The app listens to the single Firestore document `organisations/{uid}`. A server-confirmed document grants the organisation view. A confirmed missing document gives the seeker view. Cached data, pending writes and read errors show a verification message with Retry and Sign out. Switching user IDs creates a fresh subscription. Adding or removing approval updates an open session.

The existence of the document means approval. Only a trusted administrator may create or delete it. Rules permit each signed-in user to get their own document. All client writes, collection listing and unrelated document access are denied. UI role checks control presentation. Future protected operations must also enforce approval in their own rules.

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

1. Tap **Register** and create a disposable account with an email address and password. Its first landing screen is **Opportunity seeker home**. Sign out and sign back in.
2. Register a second account. In the local Emulator Suite UI printed by the CLI, open **Authentication** and copy that account's UID.
3. In the emulator UI's **Firestore** tab, create the collection `organisations`. Use the copied UID as the document ID and add a string field `name` with a demo organisation name. The second user's screen changes to **Organisation dashboard**.
4. Delete that approval document in the emulator UI. The screen returns to seeker access. Sign out and confirm the sign-in form appears.

Emulator mode uses a separate Firebase app scoped to `demo-yarpoe` and requires a debug build. For a real Firebase project, email/password authentication must be enabled and the reviewed rules must be active before handling real accounts. Keep administrator credentials outside the app.

## Verification

Stop the interactive emulators before starting the automated suite on the same ports.

```sh
flutter analyze --no-pub
flutter test --no-pub
firebase emulators:exec --only auth,firestore --project demo-yarpoe 'python3 test_rules/permissions.py'
flutter build apk --debug --no-pub --dart-define=USE_FIREBASE_EMULATORS=true
```

Widget tests use controlled auth and approval events to exercise validation, loading, failure, account switching, revocation and sign-out. The Python tests use local Firebase Auth sessions and Firestore REST calls to check email/password authentication and actual database permissions. The emulator-only administrator identity seeds an approved record. All client permission assertions use ordinary user sessions or an unauthenticated request.
