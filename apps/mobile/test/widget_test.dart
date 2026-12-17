import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:bookbridge_mobile/main.dart';

void main() {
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

    await tester.tap(find.text('Profile'));
    await tester.pump(const Duration(milliseconds: 200));
    expect(find.text('Join BOOKBRIDGE'), findsOneWidget);

    await tester.tap(find.text('Sign In / Register'));
    await tester.pumpAndSettle();
    expect(find.text('Sign In to BOOKBRIDGE'), findsOneWidget);
  });
}
