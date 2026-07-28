import 'package:flutter/material.dart';

import '../../../app/design/spacing.dart';
import '../../../app/design/typography.dart';

class OnboardingTitle extends StatelessWidget {
  const OnboardingTitle({
    super.key,
    required this.headline,
    required this.supportingText,
  });

  final String headline;
  final String supportingText;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Text(
          headline,
          textAlign: TextAlign.center,
          style: AppTypography.heading,
        ),

        const SizedBox(height: AppSpacing.sm),

        Text(
          supportingText,
          textAlign: TextAlign.center,
          style: AppTypography.body,
        ),
      ],
    );
  }
}
