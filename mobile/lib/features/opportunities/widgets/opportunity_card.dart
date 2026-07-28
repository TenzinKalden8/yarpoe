import 'package:flutter/material.dart';
import '../../../shared/widgets/app_chip.dart';
import '../../../app/design/colors.dart';
import '../../../app/design/radius.dart';
import '../../../app/design/spacing.dart';
import '../../../app/design/typography.dart';

class OpportunityCard extends StatelessWidget {
  const OpportunityCard({
    super.key,
    required this.title,
    required this.organization,
    required this.location,
    required this.deadline,
  });

  final String title;
  final String organization;
  final String location;
  final String deadline;

  @override
  Widget build(BuildContext context) {
    return Container(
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
          // Organization + Bookmark
          Row(
            children: [
              Expanded(child: Text(organization, style: AppTypography.caption)),
              const Icon(
                Icons.bookmark_border_rounded,
                color: AppColors.textSecondary,
              ),
            ],
          ),

          const SizedBox(height: AppSpacing.md),

          // Internship Title
          Text(title, style: AppTypography.title),

          const SizedBox(height: AppSpacing.lg),

          // Location + Deadline
          Row(
            children: [
              const Icon(
                Icons.location_on_outlined,
                size: 18,
                color: AppColors.textSecondary,
              ),

              const SizedBox(width: AppSpacing.xs),

              Text(location, style: AppTypography.caption),

              const Spacer(),

              const Icon(
                Icons.schedule_outlined,
                size: 18,
                color: AppColors.textSecondary,
              ),

              const SizedBox(width: AppSpacing.xs),

              Text(deadline, style: AppTypography.caption),
            ],
          ),

          const SizedBox(height: AppSpacing.lg),

          Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
            children: const [
              AppChip(label: 'AI/ML'),
              AppChip(label: 'Flutter'),
              AppChip(label: 'Remote'),
            ],
          ),
        ],
      ),
    );
  }
}
