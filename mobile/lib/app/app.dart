import 'package:flutter/material.dart';

import 'router.dart';
import 'theme.dart';

class YarpoeApp extends StatelessWidget {
  const YarpoeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Yarpoe',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      routerConfig: appRouter,
    );
  }
}
