import 'package:flutter/material.dart';

import '../../../app/design/typography.dart';

class OnboardingSection extends StatelessWidget {
  const OnboardingSection({
    super.key,
    required this.title,
    required this.child,
    this.icon,
  });

  final String title;
  final Widget child;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            if (icon != null) ...[
              Icon(icon, size: 22),
              const SizedBox(width: 8),
            ],
            Text(
              title,
              style: AppTypography.title,
            ),
          ],
        ),
        const SizedBox(height: 16),
        child,
      ],
    );
  }
}