import 'package:flutter_riverpod/flutter_riverpod.dart';

enum AuthMode {
  signIn,
  signUp,
}

class AuthModeNotifier extends StateNotifier<AuthMode> {
  AuthModeNotifier() : super(AuthMode.signUp);

  void toggle() {
    state = state == AuthMode.signUp
        ? AuthMode.signIn
        : AuthMode.signUp;
  }

  void setSignIn() {
    state = AuthMode.signIn;
  }

  void setSignUp() {
    state = AuthMode.signUp;
  }
}

final authModeProvider =
    StateNotifierProvider<AuthModeNotifier, AuthMode>(
  (ref) => AuthModeNotifier(),
);