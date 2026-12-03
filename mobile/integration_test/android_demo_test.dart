import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:yarpoe/main.dart' as app;

// Only the Android virtual device's loopback alias and the disposable project.
Future<void> approve(String uid, {required bool enabled}) async {
  final client = HttpClient();
  try {
    final uri = Uri.parse(
      'http://10.0.2.2:8080/v1/projects/demo-yarpoe/databases/(default)/documents/organisations/$uid',
    );
    final req = await client.openUrl(enabled ? 'PATCH' : 'DELETE', uri);
    req.headers.set(HttpHeaders.authorizationHeader, 'Bearer owner');
    if (enabled) {
      req.headers.contentType = ContentType.json;
      req.write(
        jsonEncode({
          'fields': {
            'name': {'stringValue': 'Demo campus'},
          },
        }),
      );
    }
    final response = await req.close();
    await response.drain<void>();
    expect(response.statusCode, 200);
  } finally {
    client.close(force: true);
  }
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets(
    'publish, revoke an open editor, and clear an open detail on sign-out',
    (tester) async {
      expect(const bool.fromEnvironment('USE_FIREBASE_EMULATORS'), isTrue);
      debugPrint('Device verification: starting Yarpoe');
      await app.main();
      final demo = Firebase.app('demo');
      expect(demo.options.projectId, 'demo-yarpoe');
      final auth = FirebaseAuth.instanceFor(app: demo);
      final db = FirebaseFirestore.instanceFor(app: demo);
      await auth.signOut();

      Future<void> waitFor(Finder finder) async {
        final end = DateTime.now().add(const Duration(seconds: 60));
        while (finder.evaluate().isEmpty && DateTime.now().isBefore(end)) {
          await tester.pump(const Duration(milliseconds: 200));
        }
        expect(finder, findsWidgets);
      }

      Future<void> tap(Finder finder) async {
        debugPrint('Device verification: tapping $finder');
        await waitFor(finder);
        await tester.ensureVisible(finder.first);
        await tester.tap(finder.first);
        await tester.pump(const Duration(milliseconds: 300));
      }

      Future<void> fill(int index, String value) async {
        final field = find.byType(TextFormField).at(index);
        await waitFor(field);
        await tester.ensureVisible(field);
        await tester.enterText(field, value);
        await tester.pump();
      }

      final nonce = DateTime.now().microsecondsSinceEpoch;
      final password = 'Demo-${Random.secure().nextInt(1 << 30)}!';
      Future<void> register(String prefix) async {
        await tap(find.text('Register'));
        await fill(0, '$prefix-$nonce@example.test');
        await fill(1, password);
        await tap(find.widgetWithText(FilledButton, 'Create account'));
        await waitFor(find.text('Discover opportunities'));
      }

      await register('org');
      final uid = auth.currentUser!.uid;
      await approve(uid, enabled: true);
      await tap(find.text('Create opportunity'));
      await fill(0, 'Campus placement $nonce');
      await fill(1, 'An internship on campus.');
      await fill(2, '2020-01-01');
      await tap(find.text('Save draft'));
      await tap(find.text('Publish'));
      await waitFor(find.text('Unpublish'));
      await tap(find.text('Edit'));
      await waitFor(find.text('Save changes'));
      await approve(uid, enabled: false);
      await waitFor(find.text('Discover opportunities'));
      expect(find.text('Save changes'), findsNothing);

      await tap(find.text('Sign out'));
      await register('seeker');
      await tap(find.text('Campus placement $nonce'));
      await waitFor(find.text('Expired 2020-01-01'));
      await db.disableNetwork();
      await waitFor(find.text('Unable to verify your account role.'));
      expect(find.text('Opportunity details'), findsNothing);
      await db.enableNetwork();
      await waitFor(find.text('Discover opportunities'));
      await tap(find.text('Campus placement $nonce'));
      await auth.signOut();
      await waitFor(find.text('Register'));
      expect(find.text('Opportunity details'), findsNothing);
    },
    timeout: const Timeout(Duration(minutes: 8)),
  );
}
