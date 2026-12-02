import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'app/app.dart';
import 'features/auth/repositories/auth_repository.dart';
import 'features/auth/presentation/auth_gate.dart';
import 'firebase_options.dart';
import 'features/opportunities/data/opportunity_repository.dart';
import 'features/opportunities/presentation/opportunity_workspace.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  const local = bool.fromEnvironment('USE_FIREBASE_EMULATORS');
  if (local && !kDebugMode) {
    throw StateError('Emulators require a debug build.');
  }
  final app = local
      ? await Firebase.initializeApp(
          name: 'demo',
          options: const FirebaseOptions(
            apiKey: 'demo-key',
            appId: '1:1234567890:android:abcdef',
            messagingSenderId: '1234567890',
            projectId: 'demo-yarpoe',
          ),
        )
      : await Firebase.initializeApp(
          options: DefaultFirebaseOptions.currentPlatform,
        );
  final auth = FirebaseAuth.instanceFor(app: app);
  final db = FirebaseFirestore.instanceFor(app: app);
  // The MVP requires online verification. Keep Firestore data off disk.
  db.settings = const Settings(persistenceEnabled: false);
  if (local) {
    const host = String.fromEnvironment(
      'EMULATOR_HOST',
      defaultValue: '10.0.2.2',
    );
    await auth.useAuthEmulator(host, 9099, automaticHostMapping: false);
    db.useFirestoreEmulator(host, 8080, automaticHostMapping: false);
  }
  final repository = AuthRepository(auth);
  final listings = OpportunityRepository(db);
  runApp(
    YarpoeApp(
      home: AuthGate(
        sessions: auth.authStateChanges().map((user) => user?.uid),
        signIn: repository.signInWithEmail,
        register: repository.registerWithEmail,
        signOut: repository.signOut,
        home: (uid, name) => OpportunityWorkspace(
          key: ValueKey(name),
          repository: listings,
          uid: uid,
          organisation: name,
        ),
        approvals: (uid) => db
            .collection('organisations')
            .doc(uid)
            .snapshots(includeMetadataChanges: true)
            .map((doc) {
              if (doc.metadata.isFromCache || doc.metadata.hasPendingWrites) {
                throw StateError('Server confirmation required');
              }
              if (!doc.exists) return null;
              final name = doc.data()?['name'];
              if (name is! String || name.trim().isEmpty || name.length > 120) {
                throw StateError('Invalid approval record');
              }
              return name;
            }),
      ),
    ),
  );
}
