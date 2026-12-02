import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../features/navigation/presentation/main_navigation_screen.dart';
import '../features/splash/presentation/splash_screen.dart';
import '../features/onboarding/presentation/interest_screen.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/splash',
    routes: [
      GoRoute(
        path: '/splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: '/',
        builder: (context, state) => const InterestScreen(),
      ),

      GoRoute(
        path: '/interests',
        builder: (context, state) => const InterestScreen(),
      ),

      GoRoute(
        path: '/home',
        builder: (context, state) => const MainNavigationScreen(),
      ),
    ],
  );
});