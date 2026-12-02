import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:yarpoe/features/auth/widgets/auth_card.dart';

import '../../navigation/presentation/main_navigation_screen.dart';
import '../providers/auth_provider.dart';

class AuthGate extends ConsumerWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authStateChangesProvider);

    return authState.when(
      data: (user) {
        if (user != null) {
          return const MainNavigationScreen();
        }

        return const Scaffold(
          body: Center(
            child: Text(
              'Login Screen Coming Soon',
            ),
          ),
        );
      },
      loading: () => const Scaffold(
        body: Center(
          child: CircularProgressIndicator(),
        ),
      ),
      error: (error, stack) => Scaffold(
        body: Center(
          child: Text(
            'Something went wrong:\n$error',
            textAlign: TextAlign.center,
          ),
        ),
      ),
    );
  }
}