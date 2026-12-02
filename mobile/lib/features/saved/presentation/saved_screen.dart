import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/design/spacing.dart';
import '../../opportunities/data/opportunity_repository.dart';
import '../../opportunities/providers/saved_opportunities_provider.dart';
import '../../opportunities/widgets/opportunity_card.dart';

class SavedScreen extends ConsumerWidget {
  const SavedScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final savedIds = ref.watch(savedOpportunitiesProvider);

    const repository = OpportunityRepository();

    final savedOpportunities = repository
        .getAllOpportunities()
        .where((opportunity) => savedIds.contains(opportunity.id))
        .toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Saved'),
      ),
      body: savedOpportunities.isEmpty
          ? const Center(
              child: Text(
                'No saved opportunities yet.',
              ),
            )
          : ListView.builder(
              padding: const EdgeInsets.all(AppSpacing.lg),
              itemCount: savedOpportunities.length,
              itemBuilder: (context, index) {
                return Padding(
                  padding: const EdgeInsets.only(
                    bottom: AppSpacing.lg,
                  ),
                  child: OpportunityCard(
                    opportunity: savedOpportunities[index],
                  ),
                );
              },
            ),
    );
  }
}