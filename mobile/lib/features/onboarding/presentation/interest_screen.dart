import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/design/colors.dart';
import '../../../app/design/typography.dart';
import '../../../shared/widgets/primary_button.dart';
import '../providers/onboarding_controller.dart';
import '../widgets/career_setup_card.dart';
import '../widgets/interest_chip.dart';
import '../widgets/year_option.dart';

class InterestScreen extends ConsumerStatefulWidget {
  const InterestScreen({super.key});

  @override
  ConsumerState<InterestScreen> createState() =>
      _InterestScreenState();
}

class _InterestScreenState
    extends ConsumerState<InterestScreen> {
  static const List<String> interests = [
    'Artificial Intelligence',
    'Machine Learning',
    'Software Engineering',
    'Flutter',
    'Cybersecurity',
    'Cloud Computing',
    'Data Science',
    'UI/UX',
    'Product Management',
    'Robotics',
  ];

  static const List<String> careerGoals = [
    'Internship',
    'Hackathons',
    'Scholarships',
    'Research',
    'Full-time Job',
    'Startup',
  ];

  static const List<String> academicYears = [
    'First Year',
    'Second Year',
    'Third Year',
    'Fourth Year',
    'Graduate',
  ];

  final Set<String> selectedInterests = {};

  final Set<String> selectedGoals = {};

  String? selectedYear;

  bool _isSaving = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,

      body: SafeArea(
        child: Column(
          children: [

            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(
                  24,
                  24,
                  24,
                  120,
                ),
                child: Column(
                  crossAxisAlignment:
                      CrossAxisAlignment.start,
                  children: [

                    Text(
                      'Step 2 of 3',
                      style: AppTypography.caption.copyWith(
                        color: AppColors.primary,
                      ),
                    ),

                    const SizedBox(height: 12),

                    Text(
                      "Let's Build Your\nCareer Journey",
                      style: AppTypography.display,
                    ),

                    const SizedBox(height: 16),

                    Text(
                      "Help us recommend internships, hackathons and scholarships that actually matter to you.",
                      style: AppTypography.body.copyWith(
                        color:
                            AppColors.textSecondary,
                        height: 1.5,
                      ),
                    ),

                    const SizedBox(height: 40),

                    CareerSetupCard(
                      icon: Icons.interests_rounded,
                      title: "Interests",
                      description:
                          "Choose the areas you're most excited to learn and work in.",
                      child: Wrap(
                        spacing: 12,
                        runSpacing: 12,
                        children: interests.map((interest) {
                          return InterestChip(
                            label: interest,
                            isSelected:
                                selectedInterests
                                    .contains(interest),
                            onTap: () {
                              setState(() {
                                if (selectedInterests
                                    .contains(
                                        interest)) {
                                  selectedInterests
                                      .remove(
                                          interest);
                                } else {
                                  selectedInterests
                                      .add(
                                          interest);
                                }
                              });
                            },
                          );
                        }).toList(),
                      ),
                    ),

                    const SizedBox(height: 24),

                    CareerSetupCard(
                      icon: Icons.school_rounded,
                      title: "Academic Year",
                      description:
                          "We'll recommend opportunities appropriate for your current level.",
                      child: Column(
                        children:
                            academicYears.map((year) {
                          return Padding(
                            padding:
                                const EdgeInsets.only(
                              bottom: 12,
                            ),
                            child: YearOption(
                              label: year,
                              selected:
                                  selectedYear ==
                                      year,
                              onTap: () {
                                setState(() {
                                  selectedYear =
                                      year;
                                });
                              },
                            ),
                          );
                        }).toList(),
                      ),
                    ),

                    const SizedBox(height: 24),

                    CareerSetupCard(
                      icon: Icons.flag_rounded,
                      title: "Career Goals",
                      description:
                          "Tell us what you're looking for right now.",
                      child: Wrap(
                        spacing: 12,
                        runSpacing: 12,
                        children:
                            careerGoals.map((goal) {
                          return InterestChip(
                            label: goal,
                            isSelected:
                                selectedGoals
                                    .contains(goal),
                            onTap: () {
                              setState(() {
                                if (selectedGoals
                                    .contains(goal)) {
                                  selectedGoals
                                      .remove(goal);
                                } else {
                                  selectedGoals
                                      .add(goal);
                                }
                              });
                            },
                          );
                        }).toList(),
                      ),
                    ),
                  ],
                ),
              ),
            ),
                        Container(
              padding: const EdgeInsets.fromLTRB(
                24,
                16,
                24,
                24,
              ),
              decoration: const BoxDecoration(
                color: Colors.white,
                border: Border(
                  top: BorderSide(
                    color: AppColors.divider,
                  ),
                ),
              ),
              child: PrimaryButton(
                text: _isSaving
                    ? 'Saving...'
                    : 'Continue',
                onPressed: _isSaving
                    ? null
                    : _continue,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _continue() async {
    if (selectedInterests.isEmpty) {
      _showSnackBar(
        'Please select at least one interest.',
      );
      return;
    }

    if (selectedYear == null) {
      _showSnackBar(
        'Please select your academic year.',
      );
      return;
    }

    if (selectedGoals.isEmpty) {
      _showSnackBar(
        'Please select at least one career goal.',
      );
      return;
    }

    setState(() {
      _isSaving = true;
    });

    try {
      await ref
          .read(onboardingControllerProvider)
          .completeOnboarding(
            interests: selectedInterests.toList(),
            academicYear: selectedYear!,
            careerGoals: selectedGoals.toList(),
          );

      if (!mounted) return;

      context.go('/auth');
    } catch (_) {
      if (!mounted) return;

      _showSnackBar(
        'Something went wrong. Please try again.',
      );
    } finally {
      if (mounted) {
        setState(() {
          _isSaving = false;
        });
      }
    }
  }

  void _showSnackBar(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
      ),
    );
  }
}