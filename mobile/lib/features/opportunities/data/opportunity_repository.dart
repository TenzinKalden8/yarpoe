import '../models/opportunity.dart';
import 'mock_opportunities.dart';

class OpportunityRepository {
  const OpportunityRepository();

  List<Opportunity> getAllOpportunities() {
    return List.unmodifiable(mockOpportunities);
  }

  List<Opportunity> getFeaturedOpportunities() {
    return getAllOpportunities()
        .where((opportunity) => opportunity.isFeatured)
        .toList();
  }

  List<Opportunity> searchOpportunities(String query) {
    if (query.trim().isEmpty) {
      return getAllOpportunities();
    }

    final search = query.toLowerCase();

    return getAllOpportunities().where((opportunity) {
      return opportunity.title.toLowerCase().contains(search) ||
          opportunity.organizationName.toLowerCase().contains(search) ||
          opportunity.location.toLowerCase().contains(search) ||
          opportunity.categories.any(
            (category) => category.toLowerCase().contains(search),
          );
    }).toList();
  }

  Opportunity? getOpportunityById(String id) {
    try {
      return getAllOpportunities().firstWhere(
        (opportunity) => opportunity.id == id,
      );
    } catch (_) {
      return null;
    }
  }
}