import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../widgets/onboarding_title.dart';
import '../widgets/interest_chip.dart';
import '../../../shared/widgets/primary_button.dart';

class CareerGoalScreen extends StatefulWidget {
  const CareerGoalScreen({super.key});

  @override
  State<CareerGoalScreen> createState() => _CareerGoalScreenState();
}

class _CareerGoalScreenState extends State<CareerGoalScreen> {
  static const List<String> careerGoals = [
    'Internships',
    'Scholarships',
    'Research',
    'Full-time Jobs',
    'Volunteering',
    'Leadership',
  ];

  final Set<String> selectedGoals = {};

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const SizedBox(height: 48),

              const OnboardingTitle(
                headline: 'What is your career goal?',
                supportingText:
                    'We will recommend opportunities based on what matters most to you.',
              ),

              const SizedBox(height: 32),

              Wrap(
                spacing: 12,
                runSpacing: 12,
                children: careerGoals.map((goal) {
                  return InterestChip(
                    label: goal,
                    isSelected: selectedGoals.contains(goal),
                    onTap: () {
                      setState(() {
                        if (selectedGoals.contains(goal)) {
                          selectedGoals.remove(goal);
                        } else {
                          selectedGoals.add(goal);
                        }
                      });
                    },
                  );
                }).toList(),
              ), // Added comma to separate the mapped InterestChips from any additional widgets

              PrimaryButton(
                text: 'Continue',
                onPressed: () {
                  context.go('/home');
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
