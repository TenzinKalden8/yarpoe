import 'package:flutter/material.dart';
import 'auth_screen.dart';

class AuthGate extends StatelessWidget {
  const AuthGate({
    super.key,
    required this.home,
    required this.sessions,
    required this.approvals,
    required this.signIn,
    required this.register,
    required this.signOut,
  });
  final Widget Function(String uid, String? name) home;
  final Stream<String?> sessions;
  final Stream<String?> Function(String uid) approvals;
  final EmailAction signIn;
  final EmailAction register;
  final Future<void> Function() signOut;

  @override
  Widget build(BuildContext context) => StreamBuilder<String?>(
    stream: sessions,
    builder: (context, session) {
      if (session.hasError) {
        return const Scaffold(
          body: Center(
            child: Text('Session unavailable. Reopen Yarpoe to retry.'),
          ),
        );
      }
      if (session.connectionState == ConnectionState.waiting) {
        return const Scaffold(body: Center(child: CircularProgressIndicator()));
      }
      final uid = session.data;
      if (uid == null) return AuthScreen(signIn: signIn, register: register);
      return _AccountHome(
        key: ValueKey(uid),
        home: (name) => home(uid, name),
        approvals: () => approvals(uid),
        signOut: signOut,
      );
    },
  );
}

class _AccountHome extends StatefulWidget {
  const _AccountHome({
    required this.home,
    super.key,
    required this.approvals,
    required this.signOut,
  });
  final Widget Function(String? name) home;
  final Stream<String?> Function() approvals;
  final Future<void> Function() signOut;
  @override
  State<_AccountHome> createState() => _AccountHomeState();
}

class _AccountHomeState extends State<_AccountHome> {
  late Stream<String?> approval = widget.approvals();
  bool signingOut = false;

  Future<void> logout() async {
    setState(() => signingOut = true);
    try {
      await widget.signOut();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Sign out failed. Please try again.')),
        );
      }
    } finally {
      if (mounted) setState(() => signingOut = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Yarpoe'),
      actions: [
        TextButton(
          onPressed: signingOut ? null : logout,
          child: const Text('Sign out'),
        ),
      ],
    ),
    body: Center(
      child: StreamBuilder<String?>(
        stream: approval,
        builder: (context, role) {
          if (role.connectionState == ConnectionState.waiting) {
            return const CircularProgressIndicator();
          }
          if (role.hasError || role.connectionState != ConnectionState.active) {
            return Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text('Unable to verify your account role.'),
                TextButton(
                  onPressed: () =>
                      setState(() => approval = widget.approvals()),
                  child: const Text('Retry'),
                ),
              ],
            );
          }
          return widget.home(role.data);
        },
      ),
    ),
  );
}
