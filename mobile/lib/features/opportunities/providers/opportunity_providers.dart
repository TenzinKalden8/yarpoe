import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/opportunity_repository.dart';

final opportunityRepositoryProvider =
    Provider<OpportunityRepository>((ref) {
  return const OpportunityRepository();
});