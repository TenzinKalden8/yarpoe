import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import '../widgets/auth_card.dart';

typedef EmailAction =
    Future<void> Function({required String email, required String password});

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key, required this.signIn, required this.register});
  final EmailAction signIn;
  final EmailAction register;
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final form = GlobalKey<FormState>();
  final email = TextEditingController();
  final password = TextEditingController();
  bool creating = false;
  bool busy = false;
  String? error;
  @override
  void dispose() {
    email.dispose();
    password.dispose();
    super.dispose();
  }

  Future<void> submit() async {
    if (busy || !form.currentState!.validate()) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      final action = creating ? widget.register : widget.signIn;
      await action(email: email.text.trim(), password: password.text);
    } on FirebaseAuthException catch (e) {
      error = switch (e.code) {
        'invalid-email' => 'Enter a valid email address.',
        'weak-password' => 'Choose a stronger password.',
        'email-already-in-use' => 'Unable to register. Try signing in.',
        'too-many-requests' => 'Too many attempts. Try again later.',
        'network-request-failed' => 'Check your connection and try again.',
        'invalid-credential' ||
        'wrong-password' ||
        'user-not-found' => 'Check your email and password.',
        _ => 'Unable to authenticate. Please try again.',
      };
    } catch (_) {
      error = 'Unable to authenticate. Please try again.';
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final title = creating ? 'Create account' : 'Sign in';
    final fields = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(title, style: Theme.of(context).textTheme.headlineSmall),
        TextFormField(
          controller: email,
          enabled: !busy,
          keyboardType: TextInputType.emailAddress,
          decoration: const InputDecoration(labelText: 'Email'),
          validator: (v) =>
              RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(v?.trim() ?? '')
              ? null
              : 'Enter a valid email address.',
        ),
        TextFormField(
          controller: password,
          enabled: !busy,
          obscureText: true,
          decoration: const InputDecoration(labelText: 'Password'),
          validator: (v) {
            if (v == null || v.isEmpty) return 'Enter your password.';
            if (creating && v.length < 6) return 'Use at least 6 characters.';
            return null;
          },
        ),
        if (error != null)
          Text(
            error!,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        const SizedBox(height: 16),
        FilledButton(
          onPressed: busy ? null : submit,
          child: Text(busy ? 'Please wait…' : title),
        ),
        TextButton(
          onPressed: busy
              ? null
              : () => setState(() {
                  creating = !creating;
                  password.clear();
                  error = null;
                }),
          child: Text(creating ? 'Use existing account' : 'Register'),
        ),
      ],
    );
    return Scaffold(
      appBar: AppBar(title: const Text('Yarpoe')),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 440),
            child: AuthCard(
              child: Form(key: form, child: fields),
            ),
          ),
        ),
      ),
    );
  }
}
