import 'package:flutter_riverpod/flutter_riverpod.dart';

class SavedOpportunitiesNotifier extends Notifier<Set<String>> {
  @override
  Set<String> build() {
    return {};
  }

  bool isSaved(String opportunityId) {
    return state.contains(opportunityId);
  }

  void toggleSaved(String opportunityId) {
    if (state.contains(opportunityId)) {
      state = {...state}..remove(opportunityId);
    } else {
      state = {...state, opportunityId};
    }
  }
}

final savedOpportunitiesProvider =
    NotifierProvider<SavedOpportunitiesNotifier, Set<String>>(
  SavedOpportunitiesNotifier.new,
);