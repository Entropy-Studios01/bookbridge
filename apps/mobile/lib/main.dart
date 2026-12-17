import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/auth_provider.dart';

void main() {
  runApp(const ProviderScope(child: BookBridgeApp()));
}

class BookBridgeApp extends ConsumerStatefulWidget {
  const BookBridgeApp({super.key});

  @override
  ConsumerState<BookBridgeApp> createState() => _BookBridgeAppState();
}

class _BookBridgeAppState extends ConsumerState<BookBridgeApp> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(authSessionProvider.notifier).restoreSession());
  }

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
