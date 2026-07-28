import 'package:flutter/material.dart';

import '../widgets/onboarding_title.dart';
import '../widgets/interest_chip.dart';
import '../../../shared/widgets/primary_button.dart';

class AcademicYearScreen extends StatefulWidget {
  const AcademicYearScreen({super.key});

  @override
  State<AcademicYearScreen> createState() => _AcademicYearScreenState();
}

class _AcademicYearScreenState extends State<AcademicYearScreen> {
  static const List<String> academicYears = [
    'First Year',
    'Second Year',
    'Third Year',
    'Fourth Year',
    'Graduate',
    'Other',
  ];

  final Set<String> selectedYears = {};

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
                headline: 'Choose your academic year',
                supportingText: 'Select your current academic year.',
              ),

              const SizedBox(height: 32),

              Wrap(
                spacing: 12,
                runSpacing: 12,
                children: academicYears.map((year) {
                  return InterestChip(
                    label: year,
                    isSelected: selectedYears.contains(year),
                    onTap: () {
                      setState(() {
                        if (selectedYears.contains(year)) {
                          selectedYears.remove(year);
                        } else {
                          selectedYears.add(year);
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
