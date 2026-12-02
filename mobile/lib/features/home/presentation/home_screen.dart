import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/design/spacing.dart';
import '../../../shared/widgets/app_search_bar.dart';
import '../../../shared/widgets/section_heading.dart';
import '../../opportunities/providers/opportunity_providers.dart';
import '../../opportunities/widgets/opportunity_card.dart';
import '../widgets/home_header.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final repository = ref.watch(opportunityRepositoryProvider);

    final opportunities = repository.getAllOpportunities();

    final featuredOpportunities = opportunities
        .where((opportunity) => opportunity.isFeatured)
        .toList();

    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const HomeHeader(userName: 'Tenzin Kalden'),

              const SizedBox(height: AppSpacing.xl),

              const AppSearchBar(),

              const SizedBox(height: AppSpacing.xl),

              SectionHeading(
                title: 'Recommended for You',
                actionText: 'See all',
                onPressed: () {},
              ),

              const SizedBox(height: AppSpacing.md),

              ...featuredOpportunities.map(
                (opportunity) => Padding(
                  padding: const EdgeInsets.only(bottom: AppSpacing.lg),
                  child: OpportunityCard(
                    opportunity: opportunity,
                  ),
                ),
              ),

              const SizedBox(height: AppSpacing.lg),

              SectionHeading(
                title: 'Recently Posted',
                actionText: 'See all',
                onPressed: () {},
              ),

              const SizedBox(height: AppSpacing.md),

              ...opportunities.map(
                (opportunity) => Padding(
                  padding: const EdgeInsets.only(bottom: AppSpacing.lg),
                  child: OpportunityCard(
                    opportunity: opportunity,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}