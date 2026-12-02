import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:yarpoe/features/auth/presentation/auth_gate.dart';
import 'package:yarpoe/features/auth/presentation/auth_screen.dart';

void main() {
  testWidgets('registration validates input and submits trimmed email once', (
    tester,
  ) async {
    final pending = Completer<void>();
    final calls = <String>[];
    await tester.pumpWidget(
      MaterialApp(
        home: AuthScreen(
          signIn: ({required email, required password}) async =>
              fail('Unexpected sign in'),
          register: ({required email, required password}) {
            calls.add('$email/$password');
            return pending.future;
          },
        ),
      ),
    );
    await tester.tap(find.text('Register'));
    await tester.pump();
    final fields = find.byType(TextFormField);
    await tester.enterText(fields.first, 'wrong');
    await tester.enterText(fields.last, '123');
    final submit = find.byType(FilledButton);
    await tester.tap(submit);
    await tester.pump();
    expect(find.text('Enter a valid email address.'), findsOneWidget);
    expect(find.text('Use at least 6 characters.'), findsOneWidget);
    expect(calls, isEmpty);
    await tester.enterText(fields.first, '  seeker@example.test ');
    await tester.enterText(fields.last, 'example!');
    await tester.tap(submit);
    await tester.pump();
    expect(tester.widget<FilledButton>(submit).onPressed, isNull);
    expect(calls, ['seeker@example.test/example!']);
    pending.complete();
    await tester.pump();
    expect(tester.widget<FilledButton>(submit).onPressed, isNotNull);
  });

  testWidgets('sign-in errors allow another attempt', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: AuthScreen(
          signIn: ({required email, required password}) async =>
              throw FirebaseAuthException(code: 'invalid-credential'),
          register: ({required email, required password}) async =>
              fail('Unexpected registration'),
        ),
      ),
    );
    final fields = find.byType(TextFormField);
    await tester.enterText(fields.first, 'seeker@example.test');
    await tester.enterText(fields.last, 'example!');
    await tester.tap(find.byType(FilledButton));
    await tester.pump();
    expect(find.text('Check your email and password.'), findsOneWidget);
    expect(
      tester.widget<FilledButton>(find.byType(FilledButton)).onPressed,
      isNotNull,
    );
  });

  testWidgets(
    'account changes, verification failures and sign-out clear privileged UI',
    (tester) async {
      final sessions = StreamController<String?>.broadcast(sync: true);
      final roles = <StreamController<String?>>[];
      final checks = <String>[];
      await tester.pumpWidget(
        MaterialApp(
          home: AuthGate(
            home: (_, name) => Text(
              name == null
                  ? 'Opportunity seeker home'
                  : 'Organisation dashboard',
            ),
            sessions: sessions.stream,
            approvals: (uid) {
              checks.add(uid);
              roles.add(StreamController<String?>.broadcast(sync: true));
              return roles.last.stream;
            },
            signIn: ({required email, required password}) async {},
            register: ({required email, required password}) async {},
            signOut: () async => sessions.add(null),
          ),
        ),
      );
      Future<void> deliver() async {
        await tester.pump();
        await tester.pump();
      }

      sessions.add('first');
      await deliver();
      roles.last.add('Approved');
      await deliver();
      expect(find.text('Organisation dashboard'), findsOneWidget);
      sessions.add('second');
      await deliver();
      expect(find.text('Organisation dashboard'), findsNothing);
      roles.last.addError(StateError('Unavailable'));
      await deliver();
      expect(find.text('Unable to verify your account role.'), findsOneWidget);
      await tester.tap(find.text('Retry'));
      await deliver();
      expect(checks, ['first', 'second', 'second']);
      roles.last.add(null);
      await deliver();
      expect(find.text('Opportunity seeker home'), findsOneWidget);
      roles.last.add('Approved');
      await deliver();
      expect(find.text('Organisation dashboard'), findsOneWidget);
      roles.last.add(null);
      await deliver();
      expect(find.text('Organisation dashboard'), findsNothing);
      await tester.tap(find.text('Sign out'));
      await deliver();
      expect(find.byType(AuthScreen), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      unawaited(sessions.close());
      for (final controller in roles) {
        unawaited(controller.close());
      }
    },
  );
}
