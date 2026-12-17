import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:bookbridge_mobile/core/config/app_config.dart';
import 'package:bookbridge_mobile/core/network/api_client.dart';
import 'package:bookbridge_mobile/features/auth/auth_provider.dart';
import 'package:bookbridge_mobile/features/auth/secure_token_storage.dart';
import 'package:bookbridge_mobile/main.dart';

void main() {
  test('AppConfig.resolveMediaUrl and apiOrigin normalize URLs cleanly', () {
    expect(AppConfig.apiOrigin, 'http://10.0.2.2:4000');
    expect(AppConfig.resolveMediaUrl(null), isNull);
    expect(AppConfig.resolveMediaUrl(''), isNull);
    expect(
      AppConfig.resolveMediaUrl('https://cdn.example.com/book.jpg'),
      'https://cdn.example.com/book.jpg',
    );
    expect(
      AppConfig.resolveMediaUrl('/uploads/listings/cover.jpg'),
      'http://10.0.2.2:4000/uploads/listings/cover.jpg',
    );
  });

  test('ListingModel and UserSummaryModel parse API JSON payloads cleanly', () {
    final listing = ListingModel.fromJson({
      'id': 'l-1',
      'listingType': 'SALE',
      'status': 'AVAILABLE',
      'title': 'Concepts of Physics',
      'author': 'H.C. Verma',
      'subject': 'Physics',
      'condition': 'VERY_GOOD',
      'description': 'Clean pages',
      'city': 'Pune',
      'state': 'Maharashtra',
      'priceInr': 320,
      'negotiable': true,
      'pickupAvailable': true,
      'shippingAvailable': false,
      'owner': {'id': 'u-1', 'name': 'Aarav', 'emailVerified': true},
      'images': [
        {'imageUrl': '/uploads/listings/a.jpg'},
      ],
    });

    expect(listing.title, 'Concepts of Physics');
    expect(listing.priceInr, 320);
    expect(listing.imageUrls, ['/uploads/listings/a.jpg']);

    final user = UserSummaryModel.fromJson({
      'id': 'u-1',
      'name': 'Aarav',
      'email': 'aarav@iitb.ac.in',
      'roles': ['BUYER', 'SELLER'],
    });
    expect(user.roles, ['BUYER', 'SELLER']);
  });

  test('BookBridgeApiClient handles chat messageText contract, ISBN lookup, and API errors',
      () async {
    String? sentChatBody;
    final mockClient = MockClient((req) async {
      if (req.url.path.endsWith('/conversations/c-1/messages') && req.method == 'POST') {
        sentChatBody = req.body;
        return http.Response(jsonEncode({'id': 'm-1', 'messageText': 'Hello'}), 201);
      }
      if (req.url.path.endsWith('/books/isbn/9780262046305')) {
        return http.Response(
          jsonEncode({'isbn': '9780262046305', 'source': 'LOCAL_CATALOG', 'title': 'CLRS'}),
          200,
        );
      }
      if (req.url.path.endsWith('/me/notifications/read-all')) {
        return http.Response(jsonEncode({'updated': 2}), 200);
      }
      if (req.url.path.endsWith('/me/wishlist/l-1')) {
        return http.Response(jsonEncode({'message': 'Removed from wishlist'}), 200);
      }
      return http.Response(jsonEncode({'message': ['Invalid listing data']}), 400);
    });

    final api = BookBridgeApiClient(httpClient: mockClient);

    await api.sendChatMessage('tok-1', 'c-1', 'Hello');
    expect(jsonDecode(sentChatBody!)['messageText'], 'Hello');

    final isbn = await api.lookupBookByIsbn('9780262046305');
    expect(isbn['source'], 'LOCAL_CATALOG');

    await api.markAllNotificationsRead('tok-1');
    await api.removeFromWishlist('tok-1', 'l-1');

    await expectLater(
      () => api.createListing('tok-1', {'title': 'Bad'}),
      throwsA(
        isA<ApiException>()
            .having((e) => e.statusCode, 'statusCode', 400)
            .having((e) => e.message, 'message', contains('Invalid listing data')),
      ),
    );
  });

  test('AuthNotifier persists tokens, restores session, single-flights refresh, and cleans up on logout',
      () async {
    var refreshCallCount = 0;
    var logoutCalled = false;

    final mockClient = MockClient((req) async {
      if (req.url.path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'accessToken': 'access-1',
            'refreshToken': 'refresh-1',
            'user': {
              'id': 'u-1',
              'name': 'Priya',
              'email': 'priya@unipune.ac.in',
              'roles': ['BUYER', 'SELLER'],
            },
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/me/profile')) {
        if (req.headers['Authorization'] == 'Bearer expired-access') {
          return http.Response(jsonEncode({'message': 'Unauthorized'}), 401);
        }
        return http.Response(
          jsonEncode({
            'id': 'u-1',
            'name': 'Priya',
            'email': 'priya@unipune.ac.in',
            'roles': ['BUYER', 'SELLER'],
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/auth/refresh')) {
        refreshCallCount++;
        await Future<void>.delayed(const Duration(milliseconds: 20));
        return http.Response(
          jsonEncode({
            'accessToken': 'access-rotated-$refreshCallCount',
            'refreshToken': 'refresh-rotated-$refreshCallCount',
            'user': {
              'id': 'u-1',
              'name': 'Priya',
              'email': 'priya@unipune.ac.in',
              'roles': ['BUYER', 'SELLER'],
            },
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/auth/logout')) {
        logoutCalled = true;
        return http.Response(jsonEncode({'message': 'Logged out successfully'}), 200);
      }
      return http.Response('{}', 404);
    });

    final storage = InMemoryTokenStorage();
    final container = ProviderContainer(
      overrides: [
        apiClientProvider.overrideWithValue(BookBridgeApiClient(httpClient: mockClient)),
        tokenStorageProvider.overrideWithValue(storage),
      ],
    );
    addTearDown(container.dispose);

    // 1. Login stores tokens securely
    final ok = await container.read(authSessionProvider.notifier).login('priya@unipune.ac.in', 'Pass#1234');
    expect(ok, isTrue);
    final saved = await storage.readTokens();
    expect(saved?.accessToken, 'access-1');
    expect(saved?.refreshToken, 'refresh-1');

    // 2. Concurrent refresh shares a single /auth/refresh request
    final results = await Future.wait([
      container.read(authSessionProvider.notifier).refreshSession(),
      container.read(authSessionProvider.notifier).refreshSession(),
    ]);
    expect(results, [true, true]);
    expect(refreshCallCount, 1);
    expect(container.read(authSessionProvider).accessToken, 'access-rotated-1');

    // 3. Logout revokes session and wipes secure storage
    await container.read(authSessionProvider.notifier).logout();
    expect(logoutCalled, isTrue);
    expect(await storage.readTokens(), isNull);
    expect(container.read(authSessionProvider).isAuthenticated, isFalse);

    // 4. App restart with expired access token recovers via refresh token
    await storage.writeTokens(accessToken: 'expired-access', refreshToken: 'refresh-old');
    final restartContainer = ProviderContainer(
      overrides: [
        apiClientProvider.overrideWithValue(BookBridgeApiClient(httpClient: mockClient)),
        tokenStorageProvider.overrideWithValue(storage),
      ],
    );
    addTearDown(restartContainer.dispose);

    await restartContainer.read(authSessionProvider.notifier).restoreSession();
    expect(restartContainer.read(authSessionProvider).isAuthenticated, isTrue);
    expect(restartContainer.read(authSessionProvider).accessToken, 'access-rotated-2');
  });

  testWidgets('BookBridge mobile shell renders bottom tabs and navigates cleanly',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          tokenStorageProvider.overrideWithValue(InMemoryTokenStorage()),
        ],
        child: const BookBridgeApp(),
      ),
    );
    await tester.pump(const Duration(milliseconds: 200));

    expect(find.text('BOOKBRIDGE'), findsOneWidget);
    expect(find.text('Explore Modes'), findsOneWidget);

    await tester.tap(find.text('Browse'));
    await tester.pump(const Duration(milliseconds: 200));
    expect(find.text('Discover Books'), findsOneWidget);

    await tester.tap(find.text('List'));
    await tester.pump(const Duration(milliseconds: 200));
    expect(find.text('List a Book'), findsOneWidget);

    await tester.tap(find.text('Inbox'));
    await tester.pump(const Duration(milliseconds: 200));
    expect(find.text('Sign in to view your messages'), findsOneWidget);

    await tester.tap(find.text('Profile'));
    await tester.pump(const Duration(milliseconds: 200));
    expect(find.text('Join BOOKBRIDGE'), findsOneWidget);

    await tester.tap(find.text('Sign In / Register'));
    await tester.pumpAndSettle();
    expect(find.text('Sign In to BOOKBRIDGE'), findsOneWidget);
  });
}
