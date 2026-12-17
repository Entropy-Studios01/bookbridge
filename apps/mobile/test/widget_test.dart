import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:bookbridge_mobile/core/config/app_config.dart';
import 'package:bookbridge_mobile/core/network/api_client.dart';
import 'package:bookbridge_mobile/main.dart';

void main() {
  test('AppConfig.resolveMediaUrl normalizes relative and absolute image paths', () {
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

  testWidgets('BookBridge mobile shell renders bottom tabs and navigates cleanly',
      (WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: BookBridgeApp()));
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
