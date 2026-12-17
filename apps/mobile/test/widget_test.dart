import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:bookbridge_mobile/main.dart';

void main() {
  testWidgets('BookBridge home screen renders and navigates to Browse and Sign In',
      (WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: BookBridgeApp()));
    await tester.pumpAndSettle();

    expect(find.text('BOOKBRIDGE'), findsOneWidget);
    expect(find.text('Browse & Search Books'), findsOneWidget);

    await tester.tap(find.text('Browse & Search Books'));
    await tester.pumpAndSettle();
    expect(find.text('Discover Books'), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.tap(find.text('Sign In'));
    await tester.pumpAndSettle();
    expect(find.text('Sign In to BOOKBRIDGE'), findsOneWidget);
  });
}
