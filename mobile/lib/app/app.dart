import 'package:flutter/material.dart';
import 'design/colors.dart';

class YarpoeApp extends StatelessWidget {
  const YarpoeApp({super.key, required this.home});
  final Widget home;

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'Yarpoe',
    debugShowCheckedModeBanner: false,
    home: home,
    theme: ThemeData(
      colorScheme: ColorScheme.fromSeed(seedColor: AppColors.primary),
    ),
  );
}
