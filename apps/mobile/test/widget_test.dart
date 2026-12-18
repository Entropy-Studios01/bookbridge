import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:bookbridge_mobile/core/config/app_config.dart';
import 'package:bookbridge_mobile/core/network/api_client.dart';
import 'package:bookbridge_mobile/core/utils/image_upload_helper.dart';
import 'package:bookbridge_mobile/features/auth/auth_provider.dart';
import 'package:bookbridge_mobile/features/auth/forgot_password_screen.dart';
import 'package:bookbridge_mobile/features/auth/secure_token_storage.dart';
import 'package:bookbridge_mobile/features/listings/edit_listing_screen.dart';
import 'package:bookbridge_mobile/features/listings/my_listings_screen.dart';
import 'package:bookbridge_mobile/features/profile/edit_profile_screen.dart';
import 'package:bookbridge_mobile/features/profile/student_verification_screen.dart';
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

  test('ImageUploadHelper validates JPEG/PNG/WebP magic bytes and 5 MB limit', () {
    final validPng = Uint8List.fromList([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2]);
    final validJpeg = Uint8List.fromList([0xFF, 0xD8, 0xFF, 0xE0, 0x00]);
    final invalidExe = Uint8List.fromList([0x4D, 0x5A, 0x90, 0x00]);
    final oversized = Uint8List(ImageUploadHelper.maxImageBytes + 1);
    oversized[0] = 0xFF;
    oversized[1] = 0xD8;
    oversized[2] = 0xFF;

    expect(ImageUploadHelper.validateImageBytes(validPng, 'id.png'), isNull);
    expect(ImageUploadHelper.validateImageBytes(validJpeg, 'avatar.jpg'), isNull);
    expect(ImageUploadHelper.validateImageBytes(Uint8List(0), 'empty.png'), isNotNull);
    expect(ImageUploadHelper.validateImageBytes(invalidExe, 'bad.png'), contains('Unsupported'));
    expect(ImageUploadHelper.validateImageBytes(oversized, 'big.jpg'), contains('5 MB'));
  });

  test('BookBridgeApiClient supports profile, listing edit/delete, student multipart upload, and password reset',
      () async {
    var resetCalls = 0;
    final mockClient = MockClient((req) async {
      if (req.url.path.endsWith('/me/profile') && req.method == 'PATCH') {
        final body = jsonDecode(req.body) as Map<String, dynamic>;
        return http.Response(
          jsonEncode({
            'id': 'u-1',
            'name': body['name'],
            'email': 'aarav@example.com',
            'city': body['city'],
            'roles': ['BUYER', 'SELLER'],
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/me/avatar') && req.method == 'POST') {
        return http.Response(
          jsonEncode({
            'id': 'u-1',
            'name': 'Aarav',
            'email': 'aarav@example.com',
            'avatarUrl': '/uploads/avatars/a.png',
            'roles': ['BUYER'],
          }),
          201,
        );
      }
      if (req.url.path.endsWith('/listings/l-1') && req.method == 'PATCH') {
        return http.Response(
          jsonEncode({
            'id': 'l-1',
            'listingType': 'SALE',
            'status': 'AVAILABLE',
            'title': 'Updated Physics',
            'author': 'HC Verma',
            'subject': 'Physics',
            'condition': 'VERY_GOOD',
            'description': 'Updated description text',
            'city': 'Pune',
            'state': 'Maharashtra',
            'priceInr': 350,
            'negotiable': false,
            'pickupAvailable': true,
            'shippingAvailable': false,
            'owner': {'id': 'u-1', 'name': 'Aarav', 'emailVerified': true},
            'images': [],
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/listings/l-other') && req.method == 'DELETE') {
        return http.Response(
          jsonEncode({'message': 'You do not have permission to modify this listing'}),
          403,
        );
      }
      if (req.url.path.endsWith('/me/student-verification') && req.method == 'POST') {
        return http.Response(
          jsonEncode({
            'id': 'sv-1',
            'status': 'PENDING',
            'hasDocument': true,
            'documentUrl': '/api/v1/student-verifications/sv-1/document',
          }),
          201,
        );
      }
      if (req.url.path.endsWith('/student-verifications/sv-other/document')) {
        return http.Response(jsonEncode({'message': 'Forbidden'}), 403);
      }
      if (req.url.path.endsWith('/auth/forgot-password')) {
        return http.Response(jsonEncode({'message': 'Prepared'}), 200);
      }
      if (req.url.path.endsWith('/auth/reset-password/verify-code')) {
        final body = jsonDecode(req.body) as Map<String, dynamic>;
        if (body['code'] == '000000') {
          return http.Response(jsonEncode({'message': 'Too many invalid attempts'}), 429);
        }
        return http.Response(jsonEncode({'valid': true, 'message': 'Verified'}), 200);
      }
      if (req.url.path.endsWith('/auth/reset-password')) {
        resetCalls++;
        return http.Response(jsonEncode({'message': 'Password updated successfully'}), 200);
      }
      return http.Response('{}', 404);
    });

    final api = BookBridgeApiClient(httpClient: mockClient);

    final profile = await api.updateMyProfile('tok', {'name': 'Aarav K', 'city': 'Pune'});
    expect(profile['name'], 'Aarav K');

    final avatar = await api.uploadMyAvatar('tok', bytes: [0x89, 0x50, 0x4E, 0x47], filename: 'av.png');
    expect(avatar['avatarUrl'], '/uploads/avatars/a.png');

    final updated = await api.updateListing('tok', 'l-1', {'title': 'Updated Physics', 'priceInr': 350});
    expect(updated.title, 'Updated Physics');

    await expectLater(
      () => api.deleteListing('tok', 'l-other'),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', 403)),
    );

    final verif = await api.submitStudentVerification(
      'tok',
      studentEmail: 'aarav@iitb.ac.in',
      fileBytes: [0xFF, 0xD8, 0xFF],
      fileName: 'id.jpg',
    );
    expect(verif['status'], 'PENDING');

    await expectLater(
      () => api.fetchProtectedBytes('tok', '/api/v1/student-verifications/sv-other/document'),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', 403)),
    );

    await api.forgotPassword('aarav@example.com');
    final verifyRes = await api.verifyResetCode(email: 'aarav@example.com', code: '123456');
    expect(verifyRes['valid'], isTrue);

    await expectLater(
      () => api.verifyResetCode(email: 'aarav@example.com', code: '000000'),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', 429)),
    );

    final resetRes = await api.resetPassword(
      email: 'aarav@example.com',
      code: '123456',
      newPassword: 'NewPassword1',
    );
    expect(resetRes['message'], contains('updated'));
    expect(resetCalls, 1);
  });

  testWidgets('ForgotPasswordScreen validates email, verifies code, and validates new password',
      (WidgetTester tester) async {
    final mockClient = MockClient((req) async {
      if (req.url.path.endsWith('/auth/forgot-password')) {
        return http.Response(jsonEncode({'message': 'Reset code prepared'}), 200);
      }
      if (req.url.path.endsWith('/auth/reset-password/verify-code')) {
        return http.Response(jsonEncode({'valid': true, 'message': 'Code verified'}), 200);
      }
      if (req.url.path.endsWith('/auth/reset-password')) {
        return http.Response(jsonEncode({'message': 'Password updated successfully'}), 200);
      }
      return http.Response('{}', 404);
    });

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(BookBridgeApiClient(httpClient: mockClient)),
          tokenStorageProvider.overrideWithValue(InMemoryTokenStorage()),
        ],
        child: const MaterialApp(home: ForgotPasswordScreen()),
      ),
    );

    await tester.tap(find.byKey(const ValueKey('forgot_send_button')));
    await tester.pump();
    expect(find.text('Enter a valid email address'), findsOneWidget);

    await tester.enterText(find.byKey(const ValueKey('forgot_email_field')), 'aarav@example.com');
    await tester.tap(find.byKey(const ValueKey('forgot_send_button')));
    await tester.pumpAndSettle();

    expect(find.text('Verify Reset Code'), findsOneWidget);
    await tester.enterText(find.byKey(const ValueKey('reset_otp_field')), '123456');
    await tester.tap(find.byKey(const ValueKey('verify_otp_button')));
    await tester.pumpAndSettle();

    expect(find.text('Create New Password'), findsOneWidget);
    await tester.enterText(find.byKey(const ValueKey('new_password_field')), 'NewPass123');
    await tester.enterText(find.byKey(const ValueKey('confirm_password_field')), 'Mismatch1');
    await tester.tap(find.byKey(const ValueKey('submit_reset_button')));
    await tester.pump();
    expect(find.text('Passwords do not match'), findsOneWidget);

    await tester.enterText(find.byKey(const ValueKey('confirm_password_field')), 'NewPass123');
    await tester.tap(find.byKey(const ValueKey('submit_reset_button')));
    await tester.pumpAndSettle();
    expect(find.text('Password Reset Complete'), findsOneWidget);
  });

  testWidgets('EditProfileScreen loads profile, recovers expired token, and saves updates',
      (WidgetTester tester) async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'expired-tok', refreshToken: 'refresh-tok');

    var patchedBody = <String, dynamic>{};
    final mockClient = MockClient((req) async {
      if (req.url.path.endsWith('/me/profile') && req.method == 'GET') {
        if (req.headers['Authorization'] == 'Bearer expired-tok') {
          return http.Response(jsonEncode({'message': 'Unauthorized'}), 401);
        }
        return http.Response(
          jsonEncode({
            'id': 'u-1',
            'name': 'Priya',
            'email': 'priya@example.com',
            'bio': 'Reader',
            'city': 'Jaipur',
            'state': 'Rajasthan',
            'preferredLanguage': 'en',
            'interests': ['Physics'],
            'roles': ['BUYER'],
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/auth/refresh')) {
        return http.Response(
          jsonEncode({
            'accessToken': 'fresh-tok',
            'refreshToken': 'fresh-refresh',
            'user': {
              'id': 'u-1',
              'name': 'Priya',
              'email': 'priya@example.com',
              'roles': ['BUYER'],
            },
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/me/profile') && req.method == 'PATCH') {
        patchedBody = jsonDecode(req.body) as Map<String, dynamic>;
        return http.Response(
          jsonEncode({
            'id': 'u-1',
            'name': patchedBody['name'],
            'email': 'priya@example.com',
            'city': patchedBody['city'],
            'state': patchedBody['state'],
            'roles': ['BUYER'],
          }),
          200,
        );
      }
      return http.Response('{}', 404);
    });

    final container = ProviderContainer(
      overrides: [
        apiClientProvider.overrideWithValue(BookBridgeApiClient(httpClient: mockClient)),
        tokenStorageProvider.overrideWithValue(storage),
      ],
    );
    addTearDown(container.dispose);
    await container.read(authSessionProvider.notifier).restoreSession();

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(home: EditProfileScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Priya'), findsOneWidget);
    await tester.enterText(find.byKey(const ValueKey('profile_name_field')), 'Priya Sharma');
    await tester.enterText(find.byKey(const ValueKey('profile_city_field')), 'Pune');
    await tester.scrollUntilVisible(
      find.byKey(const ValueKey('profile_save_button')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(find.byKey(const ValueKey('profile_save_button')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('profile_save_button')));
    await tester.pumpAndSettle();

    expect(patchedBody['name'], 'Priya Sharma');
    expect(patchedBody['city'], 'Pune');
  });

  testWidgets('MyListingsScreen renders own listings and confirms deletion cleanly',
      (WidgetTester tester) async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'tok-1', refreshToken: 'ref-1');

    var deleted = false;
    final mockClient = MockClient((req) async {
      if (req.url.path.endsWith('/me/profile')) {
        return http.Response(
          jsonEncode({
            'id': 'u-1',
            'name': 'Priya',
            'email': 'priya@example.com',
            'roles': ['BUYER', 'SELLER'],
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/me/listings')) {
        return http.Response(
          jsonEncode(
            deleted
                ? []
                : [
                    {
                      'id': 'l-1',
                      'listingType': 'SALE',
                      'status': 'AVAILABLE',
                      'title': 'HC Verma Physics',
                      'author': 'H.C. Verma',
                      'subject': 'Physics',
                      'condition': 'VERY_GOOD',
                      'description': 'Clean pages',
                      'city': 'Pune',
                      'state': 'Maharashtra',
                      'priceInr': 320,
                      'negotiable': false,
                      'pickupAvailable': true,
                      'shippingAvailable': false,
                      'owner': {'id': 'u-1', 'name': 'Priya', 'emailVerified': true},
                      'images': [],
                    },
                  ],
          ),
          200,
        );
      }
      if (req.url.path.endsWith('/listings/l-1') && req.method == 'DELETE') {
        deleted = true;
        return http.Response(jsonEncode({'message': 'Listing deleted successfully'}), 200);
      }
      return http.Response('{}', 404);
    });

    final container = ProviderContainer(
      overrides: [
        apiClientProvider.overrideWithValue(BookBridgeApiClient(httpClient: mockClient)),
        tokenStorageProvider.overrideWithValue(storage),
      ],
    );
    addTearDown(container.dispose);
    await container.read(authSessionProvider.notifier).restoreSession();

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(home: MyListingsScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('HC Verma Physics'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('delete_listing_l-1')));
    await tester.pumpAndSettle();
    expect(find.text('Delete Listing?'), findsOneWidget);

    await tester.tap(find.widgetWithText(FilledButton, 'Delete'));
    await tester.pumpAndSettle();

    expect(deleted, isTrue);
    expect(find.text('No book listings yet'), findsOneWidget);
  });

  testWidgets('EditListingScreen enforces owner check and saves listing updates',
      (WidgetTester tester) async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'tok-1', refreshToken: 'ref-1');

    var patched = <String, dynamic>{};
    final mockClient = MockClient((req) async {
      if (req.url.path.endsWith('/me/profile')) {
        return http.Response(
          jsonEncode({
            'id': 'u-1',
            'name': 'Priya',
            'email': 'priya@example.com',
            'roles': ['BUYER', 'SELLER'],
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/listings/l-foreign') && req.method == 'GET') {
        return http.Response(
          jsonEncode({
            'id': 'l-foreign',
            'listingType': 'SALE',
            'status': 'AVAILABLE',
            'title': 'Other User Book',
            'author': 'Someone',
            'subject': 'Math',
            'condition': 'GOOD',
            'description': 'Owned by someone else',
            'city': 'Delhi',
            'state': 'Delhi',
            'priceInr': 200,
            'negotiable': false,
            'pickupAvailable': true,
            'shippingAvailable': false,
            'owner': {'id': 'u-other', 'name': 'Other', 'emailVerified': true},
            'images': [],
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/listings/l-own') && req.method == 'GET') {
        return http.Response(
          jsonEncode({
            'id': 'l-own',
            'listingType': 'SALE',
            'status': 'AVAILABLE',
            'title': 'Old Physics',
            'author': 'HC Verma',
            'subject': 'Physics',
            'condition': 'VERY_GOOD',
            'description': 'Clean copy with minimal marks',
            'city': 'Pune',
            'state': 'Maharashtra',
            'priceInr': 300,
            'negotiable': false,
            'pickupAvailable': true,
            'shippingAvailable': false,
            'owner': {'id': 'u-1', 'name': 'Priya', 'emailVerified': true},
            'images': [],
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/listings/l-own') && req.method == 'PATCH') {
        patched = jsonDecode(req.body) as Map<String, dynamic>;
        return http.Response(
          jsonEncode({
            'id': 'l-own',
            'listingType': 'SALE',
            'status': 'AVAILABLE',
            'title': patched['title'],
            'author': patched['author'],
            'subject': patched['subject'],
            'condition': patched['condition'],
            'description': patched['description'],
            'city': patched['city'],
            'state': patched['state'],
            'priceInr': patched['priceInr'],
            'negotiable': false,
            'pickupAvailable': true,
            'shippingAvailable': false,
            'owner': {'id': 'u-1', 'name': 'Priya', 'emailVerified': true},
            'images': [],
          }),
          200,
        );
      }
      return http.Response('{}', 404);
    });

    final container = ProviderContainer(
      overrides: [
        apiClientProvider.overrideWithValue(BookBridgeApiClient(httpClient: mockClient)),
        tokenStorageProvider.overrideWithValue(storage),
      ],
    );
    addTearDown(container.dispose);
    await container.read(authSessionProvider.notifier).restoreSession();

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(home: EditListingScreen(listingId: 'l-foreign')),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('do not have permission'), findsOneWidget);

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(
          key: ValueKey('own_edit_app'),
          home: EditListingScreen(key: ValueKey('own_edit'), listingId: 'l-own'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.enterText(find.byKey(const ValueKey('edit_listing_title')), 'Updated Physics');
    await tester.scrollUntilVisible(
      find.byKey(const ValueKey('edit_listing_save_button')),
      250,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(find.byKey(const ValueKey('edit_listing_save_button')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('edit_listing_save_button')));
    await tester.pumpAndSettle();

    expect(patched['title'], 'Updated Physics');
  });

  testWidgets('StudentVerificationScreen renders PENDING lock and REJECTED resubmission state',
      (WidgetTester tester) async {
    final storage = InMemoryTokenStorage();
    await storage.writeTokens(accessToken: 'tok-1', refreshToken: 'ref-1');

    var statusToReturn = 'PENDING';
    final mockClient = MockClient((req) async {
      if (req.url.path.endsWith('/me/profile')) {
        return http.Response(
          jsonEncode({
            'id': 'u-1',
            'name': 'Priya',
            'email': 'priya@example.com',
            'roles': ['BUYER'],
          }),
          200,
        );
      }
      if (req.url.path.endsWith('/colleges')) {
        return http.Response(jsonEncode({'items': [], 'total': 0}), 200);
      }
      if (req.url.path.endsWith('/me/student-verification') && req.method == 'GET') {
        return http.Response(
          jsonEncode([
            {
              'id': 'sv-1',
              'status': statusToReturn,
              'enrollmentNumber': 'EN-101',
              'reviewNote': statusToReturn == 'REJECTED' ? 'Photo blurry' : null,
              'hasDocument': true,
              'documentUrl': '/api/v1/student-verifications/sv-1/document',
            },
          ]),
          200,
        );
      }
      return http.Response('{}', 404);
    });

    final container = ProviderContainer(
      overrides: [
        apiClientProvider.overrideWithValue(BookBridgeApiClient(httpClient: mockClient)),
        tokenStorageProvider.overrideWithValue(storage),
      ],
    );
    addTearDown(container.dispose);
    await container.read(authSessionProvider.notifier).restoreSession();

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(home: StudentVerificationScreen()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Verification Pending Review'), findsOneWidget);
    expect(find.byKey(const ValueKey('submit_student_id_button')), findsNothing);

    statusToReturn = 'REJECTED';
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(key: ValueKey('rejected_verif'), home: StudentVerificationScreen()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Verification Rejected'), findsOneWidget);
    expect(find.text('Resubmit Verification Proof'), findsOneWidget);
    expect(find.byKey(const ValueKey('submit_student_id_button')), findsOneWidget);
  });
}
