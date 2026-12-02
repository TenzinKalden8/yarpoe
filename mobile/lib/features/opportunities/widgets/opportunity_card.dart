import 'package:flutter/material.dart';

import '../../../app/design/colors.dart';
import '../../../app/design/radius.dart';
import '../../../app/design/spacing.dart';
import '../../../app/design/typography.dart';
import '../../../shared/widgets/app_chip.dart';
import '../models/opportunity.dart';
import '../presentation/opportunity_detail_screen.dart';

class OpportunityCard extends StatelessWidget {
  const OpportunityCard({
    super.key,
    required this.opportunity,
  });

  final Opportunity opportunity;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => OpportunityDetailScreen(
              opportunity: opportunity,
            ),
          ),
        );
      },
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(AppSpacing.lg),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(AppRadius.xl),
          border: Border.all(color: AppColors.divider),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.04),
              blurRadius: 12,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const CircleAvatar(
                  radius: 16,
                  child: Icon(Icons.business, size: 18),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Text(
                    opportunity.organizationName,
                    style: AppTypography.caption,
                  ),
                ),
              ],
            ),

            const SizedBox(height: AppSpacing.md),

            Text(
              opportunity.title,
              style: AppTypography.title,
            ),

            const SizedBox(height: AppSpacing.lg),

            Row(
              children: [
                const Icon(
                  Icons.location_on_outlined,
                  size: 18,
                  color: AppColors.textSecondary,
                ),
                const SizedBox(width: AppSpacing.xs),
                Text(
                  opportunity.location,
                  style: AppTypography.caption,
                ),
                const Spacer(),
                const Icon(
                  Icons.schedule_outlined,
                  size: 18,
                  color: AppColors.textSecondary,
                ),
                const SizedBox(width: AppSpacing.xs),
                Text(
                  '${opportunity.applicationDeadline.day}/${opportunity.applicationDeadline.month}/${opportunity.applicationDeadline.year}',
                  style: AppTypography.caption,
                ),
              ],
            ),

            const SizedBox(height: AppSpacing.lg),

            Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.sm,
              children: opportunity.categories
                  .map((category) => AppChip(label: category))
                  .toList(),
            ),
          ],
        ),
      ),
    );
  }
}