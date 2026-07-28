import 'package:flutter/material.dart';

import '../widgets/onboarding_title.dart';
import '../widgets/interest_chip.dart';
import '../../../shared/widgets/primary_button.dart';

class InterestScreen extends StatefulWidget {
  const InterestScreen({super.key});

  @override
  State<InterestScreen> createState() => _InterestScreenState();
}

class _InterestScreenState extends State<InterestScreen> {
  static const List<String> interests = [
    'Artificial Intelligence',
    'Software Engineering',
    'Machine Learning',
    'Cybersecurity',
    'Data Science',
    'Flutter',
    'Cloud Computing',
    'UI/UX',
  ];

  final Set<String> selectedInterests = {};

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
                headline: 'Choose your interests',
                supportingText: 'Select topics to personalize your experience.',
              ),

              const SizedBox(height: 32),

              Wrap(
                spacing: 12,
                runSpacing: 12,
                children: interests.map((interest) {
                  return InterestChip(
                    label: interest,
                    isSelected: selectedInterests.contains(interest),
                    onTap: () {
                      setState(() {
                        if (selectedInterests.contains(interest)) {
                          selectedInterests.remove(interest);
                        } else {
                          selectedInterests.add(interest);
                        }
                      });
                    },
                  );
                }).toList(),
              ), // Added comma to separate the mapped InterestChips from any additional widgets

              PrimaryButton(text: 'Continue', onPressed: () {}),
            ],
          ),
        ),
      ),
    );
  }
}
