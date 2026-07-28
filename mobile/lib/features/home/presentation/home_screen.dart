import 'package:flutter/material.dart';

import '../../../app/design/spacing.dart';
import '../../../shared/widgets/section_heading.dart';
import '../../opportunities/widgets/opportunity_card.dart';
import '../widgets/home_header.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Greeting
              const HomeHeader(userName: 'Tenzin Kalden'),

              const SizedBox(height: AppSpacing.xxl),

              // Recommended
              SectionHeading(
                title: 'Recommended for You',
                actionText: 'See all',
                onPressed: () {},
              ),

              const SizedBox(height: AppSpacing.md),

              const OpportunityCard(
                title: 'Summer Internship',
                organization: 'CTA Sherig',
                location: 'Remote',
                deadline: '5 days left',
              ),

              const SizedBox(height: AppSpacing.lg),

              // Recently Posted
              SectionHeading(
                title: 'Recently Posted',
                actionText: 'See all',
                onPressed: () {},
              ),

              const SizedBox(height: AppSpacing.md),

              const OpportunityCard(
                title: 'Research Assistant',
                organization: 'Tibet Policy Institute',
                location: 'Dharamshala',
                deadline: '12 days left',
              ),

              const SizedBox(height: AppSpacing.md),

              const OpportunityCard(
                title: 'Google Student Ambassador',
                organization: 'Google',
                location: 'Remote',
                deadline: '3 days left',
              ),

              const SizedBox(height: AppSpacing.xxl),
            ],
          ),
        ),
      ),
    );
  }
}
