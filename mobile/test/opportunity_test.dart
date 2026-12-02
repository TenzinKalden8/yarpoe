import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:yarpoe/features/opportunities/models/opportunity.dart';
import 'package:yarpoe/features/opportunities/presentation/opportunity_editor.dart';
import 'package:yarpoe/features/opportunities/presentation/opportunity_detail_screen.dart';
import 'package:yarpoe/features/opportunities/presentation/opportunity_workspace.dart';

Opportunity sample(
  String title,
  String name,
  String type, {
  bool published = true,
}) => Opportunity(
  id: title,
  title: title,
  description: 'Work with our team.',
  ownerUid: 'a',
  organisationName: name,
  type: type,
  deadline: DateTime.utc(2028, 2, 29),
  applicationUrl: 'https://example.org/apply',
  published: published,
);

void main() {
  test('a deadline expires after its calendar day', () {
    final deadline = DateTime.utc(2028, 2, 29);
    expect(
      deadlineStatus(deadline, now: DateTime(2028, 2, 29, 23, 59)),
      'Apply by 2028-02-29',
    );
    expect(
      deadlineStatus(deadline, now: DateTime(2028, 3, 1)),
      'Expired 2028-02-29',
    );
  });

  test('deadlines must be real dates and application links must be HTTPS', () {
    expect(parseDeadline('2028-02-29'), DateTime.utc(2028, 2, 29));
    for (final date in [
      '2027-02-29',
      '2028-04-31',
      '2028-13-01',
      '02/03/2028',
    ]) {
      expect(parseDeadline(date), isNull);
    }
    expect(
      applicationUri('https://example.org/apply?q=1#details')?.host,
      'example.org',
    );
    for (final link in [
      'http://example.org',
      'javascript:alert(1)',
      'https://user@example.org',
      'https:///missing',
      'https://example.org/bad path',
      'file:///tmp/demo',
      'https://example.org/\\bad',
    ]) {
      expect(applicationUri(link), isNull);
    }
  });

  testWidgets(
    'discovery combines title or organisation search with type and excludes drafts',
    (tester) async {
      final opened = <String>[];
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: DiscoveryList(
              items: [
                sample('Research award', 'Campus North', 'scholarship'),
                sample('Lab role', 'Research Board', 'internship'),
                sample(
                  'Internal award',
                  'Campus North',
                  'scholarship',
                  published: false,
                ),
              ],
              onOpen: (o) => opened.add(o.id),
            ),
          ),
        ),
      );
      expect(find.text('Internal award'), findsNothing);
      await tester.enterText(find.byType(TextField), '  RESEARCH ');
      await tester.pump();
      expect(find.text('Research award'), findsOneWidget);
      expect(find.text('Lab role'), findsOneWidget);
      await tester.tap(find.text('All types'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('internship').last);
      await tester.pumpAndSettle();
      expect(find.text('Research award'), findsNothing);
      await tester.tap(find.text('Lab role'));
      expect(opened, ['Lab role']);
      await tester.enterText(find.byType(TextField), 'absent');
      await tester.pump();
      expect(find.text('No matching opportunities.'), findsOneWidget);
    },
  );

  testWidgets(
    'editing validates input, keeps ownership and can remove an application link',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(700, 1100));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      Opportunity? saved;
      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) => Scaffold(
              body: TextButton(
                onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => OpportunityEditor(
                      id: 'fixed',
                      uid: 'a',
                      name: 'Trusted',
                      initial: sample('Old', 'Trusted', 'full-time job'),
                      save: (item) async {
                        saved = item;
                      },
                    ),
                  ),
                ),
                child: const Text('Edit'),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Edit'));
      await tester.pumpAndSettle();
      final fields = find.byType(TextFormField);
      await tester.enterText(fields.at(0), ' ');
      await tester.enterText(fields.at(2), '2027-02-29');
      await tester.enterText(fields.at(3), 'http://example.org');
      await tester.tap(find.text('Save changes'));
      await tester.pump();
      expect(find.text('Enter a title.'), findsOneWidget);
      expect(find.text('Enter a valid date as YYYY-MM-DD.'), findsOneWidget);
      expect(saved, isNull);
      await tester.enterText(fields.at(0), '  New title  ');
      await tester.enterText(fields.at(2), '2028-03-01');
      await tester.enterText(fields.at(3), '');
      await tester.tap(find.text('Save changes'));
      await tester.pumpAndSettle();
      expect(saved!.title, 'New title');
      expect(saved!.ownerUid, 'a');
      expect(saved!.organisationName, 'Trusted');
      expect(saved!.published, isTrue);
      expect(saved!.applicationUrl, isNull);
    },
  );

  testWidgets('detail hides title and link after unpublishing', (tester) async {
    final updates = StreamController<Opportunity?>.broadcast(sync: true);
    await tester.pumpWidget(
      MaterialApp(home: OpportunityDetailScreen(opportunity: updates.stream)),
    );
    updates.add(sample('Lab role', 'Campus', 'fellowship'));
    await tester.pump();
    expect(
      find.text(deadlineStatus(DateTime.utc(2028, 2, 29))),
      findsOneWidget,
    );
    expect(find.text('Open application link'), findsOneWidget);
    updates.add(null);
    await tester.pump();
    expect(find.text('This opportunity is unavailable.'), findsOneWidget);
    expect(find.text('Lab role'), findsNothing);
    expect(find.text('Open application link'), findsNothing);
    unawaited(updates.close());
  });
}
