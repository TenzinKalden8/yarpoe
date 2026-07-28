import 'package:flutter/material.dart';

import '../../../app/design/colors.dart';
import '../../../app/design/spacing.dart';
import '../../../app/design/typography.dart';

class HomeHeader extends StatelessWidget {
  const HomeHeader({super.key, required this.userName});

  final String userName;

  String _getGreeting() {
    final hour = DateTime.now().hour;

    if (hour < 12) {
      return 'Good Morning ☀️';
    } else if (hour < 17) {
      return 'Good Afternoon 🌤️';
    } else {
      return 'Good Evening 🌙';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(_getGreeting(), style: AppTypography.caption),

        const SizedBox(height: AppSpacing.xs),

        Text(userName, style: AppTypography.heading),

        const SizedBox(height: AppSpacing.sm),

        Text(
          'Career Companion',
          style: AppTypography.body.copyWith(color: AppColors.textSecondary),
        ),
      ],
    );
  }
}
