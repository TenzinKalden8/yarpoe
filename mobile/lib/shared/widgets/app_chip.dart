import 'package:flutter/material.dart';

import '../../app/design/colors.dart';
import '../../app/design/radius.dart';
import '../../app/design/spacing.dart';
import '../../app/design/typography.dart';

class AppChip extends StatelessWidget {
  const AppChip({super.key, required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: AppColors.primary.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Text(
        label,
        style: AppTypography.label.copyWith(color: AppColors.primary),
      ),
    );
  }
}
