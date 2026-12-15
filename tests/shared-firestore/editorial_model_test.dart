import 'dart:convert';
import 'dart:io';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:yarpoe/features/opportunities/models/opportunity.dart';

class EditorialSnapshot implements DocumentSnapshot<Map<String, dynamic>> {
  EditorialSnapshot(this.fields);

  final Map<String, dynamic> fields;

  @override
  String get id => 'editorial-fixture';

  @override
  Map<String, dynamic> data() => fields;

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  test(
    'Flutter decodes the canonical editorial record verified on the emulator',
    () {
      final wireFields =
          jsonDecode(
                File(
                  '../tests/shared-firestore/editorial-fields.json',
                ).readAsStringSync(),
              )
              as Map<String, dynamic>;
      final fields = wireFields.map((name, value) {
        final field = (value as Map<String, dynamic>).entries.single;
        return MapEntry(name, switch (field.key) {
          'timestampValue' => Timestamp.fromDate(
            DateTime.parse(field.value as String),
          ),
          'stringValue' || 'booleanValue' => field.value,
          _ => throw FormatException(
            'Unexpected Firestore field type: ${field.key}',
          ),
        });
      });

      final item = Opportunity.fromDocument(EditorialSnapshot(fields));
      expect(item.id, 'editorial-fixture');
      expect(item.title, 'Editorial Internship');
      expect(item.description, 'A fictional editorial listing.');
      expect(item.organisationName, 'Editorial Demo');
      expect(item.ownerUid, 'yarpoe-web-editorial');
      expect(opportunityTypes, contains(item.type));
      expect(item.deadline, DateTime.utc(2099, 5, 20));
      expect(item.published, isTrue);
      expect(applicationUri(item.applicationUrl!)?.host, 'example.org');
    },
  );
}
