import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../app/design/colors.dart';
import '../../../app/design/spacing.dart';
import '../../../app/design/typography.dart';
import '../../../shared/widgets/primary_button.dart';

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.xl,
          ),
          child: Column(
            children: [
              const Spacer(flex: 2),

              // TODO: Replace with Yarpoe logo
              const FlutterLogo(size: 88),

              const SizedBox(height: 24),

              const Text(
                'Yarpoe',
                style: AppTypography.display,
              ),

              const SizedBox(height: 8),

              Text(
                'Career Companion',
                style: AppTypography.caption.copyWith(
                  color: AppColors.textSecondary,
                ),
              ),

              const Spacer(),

              const Text(
                'Your next opportunity\nstarts here.',
                textAlign: TextAlign.center,
                style: AppTypography.heading,
              ),

              const SizedBox(height: 20),

              Text(
                'Built for students ready to grow.',
                textAlign: TextAlign.center,
                style: AppTypography.body.copyWith(
                  color: AppColors.textSecondary,
                ),
              ),

              const Spacer(flex: 2),

              PrimaryButton(
                text: 'Get Started',
                onPressed: () {
                  context.go('/interests');
                },
              ),

              const SizedBox(height: AppSpacing.xl),
            ],
          ),
        ),
      ),
    );
  }
}