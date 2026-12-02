import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../services/onboarding_service.dart';
import 'onboarding_provider.dart';

final onboardingControllerProvider =
    Provider<OnboardingController>((ref) {
  return OnboardingController(
    ref.read(onboardingServiceProvider),
  );
});

class OnboardingController {
  OnboardingController(this._service);

  final OnboardingService _service;

  Future<void> completeOnboarding({
    required List<String> interests,
    required String academicYear,
    required List<String> careerGoals,
  }) async {
    await _service.saveInterests(interests);
    await _service.saveAcademicYear(academicYear);
    await _service.saveCareerGoals(careerGoals);
    await _service.setOnboardingCompleted(true);
  }
}