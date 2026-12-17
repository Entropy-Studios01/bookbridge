import 'package:go_router/go_router.dart';
import '../../features/auth/auth_screen.dart';
import '../../features/browse/browse_screen.dart';
import '../../features/home/home_screen.dart';

final GoRouter appRouter = GoRouter(
  initialLocation: '/',
  routes: [
    GoRoute(
      path: '/',
      builder: (context, state) => const HomeScreen(),
    ),
    GoRoute(
      path: '/browse',
      builder: (context, state) => BrowseScreen(
        initialType: state.uri.queryParameters['type'],
      ),
    ),
    GoRoute(
      path: '/auth',
      builder: (context, state) => const AuthScreen(),
    ),
  ],
);
