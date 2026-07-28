import 'package:flutter/material.dart';

import '../../app/design/colors.dart';
import '../../app/design/spacing.dart';
import '../../app/design/typography.dart';

class SectionHeading extends StatelessWidget {
  const SectionHeading({
    super.key,
    required this.title,
    this.actionText,
    this.onPressed,
  });

  final String title;
  final String? actionText;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(child: Text(title, style: AppTypography.title)),

        if (actionText != null)
          TextButton(
            onPressed: onPressed,
            style: TextButton.styleFrom(
              foregroundColor: AppColors.primary,
              padding: const EdgeInsets.symmetric(horizontal: AppSpacing.sm),
            ),
            child: Text(
              actionText!,
              style: AppTypography.label.copyWith(color: AppColors.primary),
            ),
          ),
      ],
    );
  }
}
