import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';

void main() {
  runApp(const ProviderScope(child: BookBridgeApp()));
}

class BookBridgeApp extends StatelessWidget {
  const BookBridgeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'BOOKBRIDGE',
      debugShowCheckedModeBanner: false,
      theme: BookBridgeTheme.light(),
      routerConfig: appRouter,
    );
  }
}
