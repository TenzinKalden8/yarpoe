import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:yarpoe/features/auth/presentation/auth_gate.dart';
import 'package:yarpoe/features/opportunities/data/opportunity_repository.dart';
import 'package:yarpoe/features/opportunities/models/opportunity.dart';
import 'package:yarpoe/features/opportunities/presentation/opportunity_workspace.dart';

class _Listings extends Fake implements OpportunityRepository {
  final item = Opportunity(
    id: 'one',
    title: 'Campus role',
    description: 'A placement',
    organisationName: 'Campus',
    ownerUid: 'org',
    type: 'internship',
    deadline: DateTime.utc(2028),
    published: true,
  );
  @override
  Stream<List<Opportunity>> watchListings({String? ownerUid}) =>
      Stream.value([item]);
  @override
  Stream<Opportunity?> watchPublished(String id) => Stream.value(item);
}

void main() {
  testWidgets(
    'revocation removes an open editor, switching accounts removes an open detail',
    (tester) async {
      final accounts = StreamController<String?>.broadcast(sync: true);
      final approval = StreamController<String?>.broadcast(sync: true);
      final listings = _Listings();
      await tester.pumpWidget(
        MaterialApp(
          home: AuthGate(
            sessions: accounts.stream,
            approvals: (_) => approval.stream,
            home: (uid, name) => OpportunityWorkspace(
              key: ValueKey(name),
              repository: listings,
              uid: uid,
              organisation: name,
            ),
            signIn: ({required email, required password}) async {},
            register: ({required email, required password}) async {},
            signOut: () async => accounts.add(null),
          ),
        ),
      );
      accounts.add('org');
      await tester.pump();
      approval.add('Campus');
      await tester.pumpAndSettle();
      await tester.tap(find.text('Edit'));
      await tester.pumpAndSettle();
      expect(find.text('Edit opportunity'), findsOneWidget);
      approval.add(null);
      await tester.pumpAndSettle();
      expect(find.text('Edit opportunity'), findsNothing);
      expect(find.text('Save changes'), findsNothing);
      await tester.tap(find.text('Campus role'));
      await tester.pumpAndSettle();
      expect(find.text('Opportunity details'), findsOneWidget);
      accounts.add('other');
      await tester.pump();
      expect(find.text('Opportunity details'), findsNothing);
      approval.addError(StateError('Offline'));
      await tester.pumpAndSettle();
      expect(find.text('Unable to verify your account role.'), findsOneWidget);
      expect(find.text('Campus role'), findsNothing);
      unawaited(accounts.close());
      unawaited(approval.close());
    },
  );
}
