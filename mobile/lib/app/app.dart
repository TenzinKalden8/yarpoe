import '../features/opportunities/presentation/home_screen.dart';
import 'package:flutter/material.dart';
import 'theme.dart';

class YarpoeApp extends StatelessWidget {
  const YarpoeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Yarpoe',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: const HomeScreen(),
    );
  }
}