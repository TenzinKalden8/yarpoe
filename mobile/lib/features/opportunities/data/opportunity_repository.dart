import 'package:cloud_firestore/cloud_firestore.dart';
import '../models/opportunity.dart';

class OpportunityRepository {
  OpportunityRepository(FirebaseFirestore db)
    : listings = db.collection('opportunities');
  final CollectionReference<Map<String, dynamic>> listings;

  Stream<List<Opportunity>> watchListings({String? ownerUid}) {
    final query = ownerUid == null
        ? listings.where('published', isEqualTo: true)
        : listings.where('ownerUid', isEqualTo: ownerUid);
    return query.snapshots(includeMetadataChanges: true).map((snapshot) {
      if (snapshot.metadata.isFromCache || snapshot.metadata.hasPendingWrites) {
        throw StateError('Waiting for server confirmation.');
      }
      return snapshot.docs.map(Opportunity.fromDocument).toList()
        ..sort((a, b) => a.deadline.compareTo(b.deadline));
    });
  }

  Stream<Opportunity?> watchPublished(String id) =>
      listings.doc(id).snapshots(includeMetadataChanges: true).map((doc) {
        if (doc.metadata.isFromCache ||
            doc.metadata.hasPendingWrites ||
            !doc.exists ||
            doc.data()?['published'] != true) {
          return null;
        }
        return Opportunity.fromDocument(doc);
      });

  Future<void> save(Opportunity item, {required bool creating}) {
    final data = <String, dynamic>{
      'title': item.title,
      'description': item.description,
      'organisationName': item.organisationName,
      'type': item.type,
      'deadline': Timestamp.fromDate(item.deadline),
      if (item.applicationUrl != null) 'applicationUrl': item.applicationUrl,
    };
    final ref = listings.doc(item.id);
    if (creating) {
      return ref.set({...data, 'ownerUid': item.ownerUid, 'published': false});
    }
    if (item.applicationUrl == null) {
      data['applicationUrl'] = FieldValue.delete();
    }
    return ref.update(data);
  }

  Future<void> publish(String id, bool published, String organisationName) =>
      listings.doc(id).update({
        'published': published,
        'organisationName': organisationName,
      });
}
