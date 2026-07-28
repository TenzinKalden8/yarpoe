import 'package:flutter/material.dart';
import '../../../app/design/spacing.dart';
import '../../../app/design/typography.dart';
import 'package:go_router/go_router.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl),
          child: Column(
            children: [
              const Spacer(),

              // Logo placeholder
              const FlutterLogo(size: 80),

              const SizedBox(height: AppSpacing.lg),

              const Text('Yarpoe', style: AppTypography.display),

              const SizedBox(height: AppSpacing.sm),

              const Text('Career Companion', style: AppTypography.caption),

              const SizedBox(height: AppSpacing.xxxl),

              const Text(
                'Discover opportunities.\nBuild your career.',
                textAlign: TextAlign.center,
                style: AppTypography.heading,
              ),

              const SizedBox(height: AppSpacing.lg),

              const Text(
                'Find internships, scholarships,\nresearch opportunities and jobs\nfrom Tibetan organizations\nworldwide.',
                textAlign: TextAlign.center,
                style: AppTypography.body,
              ),

              const Spacer(),

              SizedBox(
                width: double.infinity,
                height: AppSpacing.xxxl,
                child: ElevatedButton(
                  onPressed: () {
                    context.go('/interests');
                  },
                  child: const Text('Get Started'),
                ),
              ),

              const SizedBox(height: AppSpacing.lg),
            ],
          ),
        ),
      ),
    );
  }
}
