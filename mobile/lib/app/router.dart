import 'package:go_router/go_router.dart';
import '../features/onboarding/presentation/interest_screen.dart';
import '../features/navigation/presentation/main_navigation_screen.dart';
import '../features/onboarding/presentation/welcome_screen.dart';

final GoRouter appRouter = GoRouter(
  initialLocation: '/home',

  routes: [
    GoRoute(path: '/', builder: (context, state) => const WelcomeScreen()),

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
