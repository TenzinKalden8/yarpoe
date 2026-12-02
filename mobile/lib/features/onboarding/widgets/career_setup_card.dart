import 'package:flutter/material.dart';

import '../../../app/design/colors.dart';
import '../../../app/design/radius.dart';
import '../../../app/design/typography.dart';

class CareerSetupCard extends StatelessWidget {
  const CareerSetupCard({
    super.key,
    required this.title,
    required this.description,
    required this.child,
    this.icon,
  });

  final String title;
  final String description;
  final Widget child;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(
          color: AppColors.divider,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              if (icon != null) ...[
                Icon(
                  icon,
                  color: AppColors.primary,
                  size: 22,
                ),
                const SizedBox(width: 10),
              ],
              Expanded(
                child: Text(
                  title,
                  style: AppTypography.title,
                ),
              ),
            ],
          ),

          const SizedBox(height: 8),

          Text(
            description,
            style: AppTypography.body.copyWith(
              color: AppColors.textSecondary,
            ),
          ),

          const SizedBox(height: 20),

          child,
        ],
      ),
    );
  }
}