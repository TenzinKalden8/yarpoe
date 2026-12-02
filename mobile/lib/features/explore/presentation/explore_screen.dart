import 'package:flutter/material.dart';

import '../../../app/design/spacing.dart';
import '../../../shared/widgets/app_chip.dart';
import '../../../shared/widgets/app_search_bar.dart';
import '../../opportunities/data/opportunity_repository.dart';
import '../../opportunities/widgets/opportunity_card.dart';

class ExploreScreen extends StatefulWidget {
  const ExploreScreen({super.key});

  @override
  State<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends State<ExploreScreen> {
  final TextEditingController searchController = TextEditingController();

  String selectedCategory = 'All';
  String searchQuery = '';

  @override
  void dispose() {
    searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final repository = const OpportunityRepository();

    const categories = [
      'All',
      'AI/ML',
      'Flutter',
      'Research',
      'Scholarship',
    ];

    final opportunities = repository.getAllOpportunities();

    final filteredOpportunities = opportunities.where((opportunity) {
      final matchesCategory =
          selectedCategory == 'All' ||
          opportunity.categories.contains(selectedCategory);

      final query = searchQuery.toLowerCase();

      final matchesSearch =
          opportunity.title.toLowerCase().contains(query) ||
          opportunity.organizationName.toLowerCase().contains(query) ||
          opportunity.location.toLowerCase().contains(query);

      return matchesCategory && matchesSearch;
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Explore'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AppSearchBar(
              controller: searchController,
              onChanged: (value) {
                setState(() {
                  searchQuery = value;
                });
              },
            ),

            const SizedBox(height: AppSpacing.lg),

            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: categories.map((category) {
                  return Padding(
                    padding: const EdgeInsets.only(
                      right: AppSpacing.sm,
                    ),
                    child: GestureDetector(
                      onTap: () {
                        setState(() {
                          selectedCategory = category;
                        });
                      },
                      child: AppChip(
                        label: category,
                        isSelected: selectedCategory == category,
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),

            const SizedBox(height: AppSpacing.xl),

            if (filteredOpportunities.isEmpty)
              const Center(
                child: Padding(
                  padding: EdgeInsets.only(
                    top: AppSpacing.xxl,
                  ),
                  child: Text(
                    'No opportunities found.',
                  ),
                ),
              )
            else
              ...filteredOpportunities.map(
                (opportunity) => Padding(
                  padding: const EdgeInsets.only(
                    bottom: AppSpacing.lg,
                  ),
                  child: OpportunityCard(
                    opportunity: opportunity,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}