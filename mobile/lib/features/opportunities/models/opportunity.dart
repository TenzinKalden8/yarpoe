import 'package:cloud_firestore/cloud_firestore.dart';

const opportunityTypes = [
  'internship',
  'full-time job',
  'scholarship',
  'fellowship',
];

Uri? applicationUri(String value) {
  final pattern = RegExp(
    r'^https://([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}([/?#][^\s\\]*)?$',
  );
  if (value.length > 2048 ||
      !pattern.hasMatch(value) ||
      value.contains(RegExp(r'[\x00-\x1f\x7f]'))) {
    return null;
  }
  return Uri.tryParse(value);
}

String dateLabel(DateTime date) =>
    date.toUtc().toIso8601String().split('T').first;

// Stored deadlines are calendar dates. The deadline day is inclusive locally.
String deadlineStatus(DateTime deadline, {DateTime? now}) {
  final today = (now ?? DateTime.now()).toLocal();
  final expired = deadline.toUtc().isBefore(
    DateTime.utc(today.year, today.month, today.day),
  );
  return '${expired ? "Expired" : "Apply by"} ${dateLabel(deadline)}';
}

DateTime? parseDeadline(String value) {
  if (!RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(value)) return null;
  final date = DateTime.tryParse('${value}T00:00:00Z');
  return date != null && date.year > 0 && dateLabel(date) == value
      ? date
      : null;
}

class Opportunity {
  const Opportunity({
    required this.id,
    required this.title,
    required this.description,
    required this.organisationName,
    required this.ownerUid,
    required this.type,
    required this.deadline,
    required this.published,
    this.applicationUrl,
  });
  final String id, title, description, organisationName, ownerUid, type;
  final DateTime deadline;
  final bool published;
  final String? applicationUrl;

  factory Opportunity.fromDocument(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data()!;
    return Opportunity(
      id: doc.id,
      title: d['title'],
      description: d['description'],
      organisationName: d['organisationName'],
      ownerUid: d['ownerUid'],
      type: d['type'],
      deadline: (d['deadline'] as Timestamp).toDate().toUtc(),
      published: d['published'],
      applicationUrl: d['applicationUrl'],
    );
  }
}
