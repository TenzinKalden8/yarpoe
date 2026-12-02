import 'package:flutter/material.dart';

import '../../../app/design/colors.dart';
import '../../../app/design/radius.dart';
import '../../../app/design/spacing.dart';
import '../../../app/design/typography.dart';
import '../models/opportunity.dart';

class OpportunityDetailScreen extends StatelessWidget {
  const OpportunityDetailScreen({
    super.key,
    required this.opportunity,
  });

  final Opportunity opportunity;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Opportunity'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              opportunity.title,
              style: AppTypography.heading,
            ),

            const SizedBox(height: AppSpacing.sm),

            Text(
              opportunity.organizationName,
              style: AppTypography.subtitle,
            ),

            const SizedBox(height: AppSpacing.xl),

            _InfoTile(
              icon: Icons.location_on_outlined,
              label: "Location",
              value: opportunity.location,
            ),

            _InfoTile(
              icon: Icons.work_outline,
              label: "Work Mode",
              value: opportunity.workMode,
            ),

            _InfoTile(
              icon: Icons.payments_outlined,
              label: "Stipend",
              value: opportunity.stipend,
            ),

            _InfoTile(
              icon: Icons.schedule,
              label: "Duration",
              value: opportunity.duration,
            ),

            const SizedBox(height: AppSpacing.xl),

            Text(
              "Description",
              style: AppTypography.title,
            ),

            const SizedBox(height: AppSpacing.sm),

            Text(
              opportunity.description,
              style: AppTypography.body,
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoTile extends StatelessWidget {
  const _InfoTile({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: AppSpacing.md),
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Row(
        children: [
          Icon(icon),

          const SizedBox(width: AppSpacing.md),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: AppTypography.caption,
                ),
                Text(
                  value,
                  style: AppTypography.body,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}