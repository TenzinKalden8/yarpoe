import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

class OnboardingService {
  static const _completedKey = 'onboarding_completed';
  static const _interestsKey = 'user_interests';
  static const _academicYearKey = 'academic_year';
  static const _careerGoalsKey = 'career_goals';

  Future<void> setOnboardingCompleted(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_completedKey, value);
  }

  Future<bool> isOnboardingCompleted() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_completedKey) ?? false;
  }

  Future<void> saveInterests(List<String> interests) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_interestsKey, jsonEncode(interests));
  }

  Future<List<String>> getInterests() async {
    final prefs = await SharedPreferences.getInstance();

    final json = prefs.getString(_interestsKey);

    if (json == null) {
      return [];
    }

    return List<String>.from(jsonDecode(json));
  }

  Future<void> saveAcademicYear(String year) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_academicYearKey, year);
  }

  Future<String?> getAcademicYear() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_academicYearKey);
  }

  Future<void> saveCareerGoals(List<String> goals) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_careerGoalsKey, jsonEncode(goals));
  }

  Future<List<String>> getCareerGoals() async {
    final prefs = await SharedPreferences.getInstance();

    final json = prefs.getString(_careerGoalsKey);

    if (json == null) {
      return [];
    }

    return List<String>.from(jsonDecode(json));
  }

  Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.remove(_completedKey);
    await prefs.remove(_interestsKey);
    await prefs.remove(_academicYearKey);
    await prefs.remove(_careerGoalsKey);
  }
}