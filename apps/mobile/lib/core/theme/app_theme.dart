import 'package:flutter/material.dart';

class BookBridgeColors {
  static const Color paperBg = Color(0xFFFAF7F2);
  static const Color paperSurface = Color(0xFFF4EFE6);
  static const Color paperBorder = Color(0xFFE7DFD2);
  static const Color inkPrimary = Color(0xFF1C1917);
  static const Color inkMuted = Color(0xFF57534E);
  static const Color forestTeal = Color(0xFF134E4A);
  static const Color forestTealLight = Color(0xFFE6F2F0);
  static const Color terracotta = Color(0xFFC26D2D);
  static const Color terracottaLight = Color(0xFFFDF3E7);
}

class BookBridgeTheme {
  static ThemeData light() {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: BookBridgeColors.forestTeal,
      primary: BookBridgeColors.forestTeal,
      secondary: BookBridgeColors.terracotta,
      surface: Colors.white,
      brightness: Brightness.light,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: BookBridgeColors.paperBg,
      appBarTheme: const AppBarTheme(
        backgroundColor: BookBridgeColors.paperBg,
        foregroundColor: BookBridgeColors.inkPrimary,
        elevation: 0,
        scrolledUnderElevation: 0.5,
      ),
      cardTheme: CardThemeData(
        color: Colors.white,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: BookBridgeColors.paperBorder),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: BookBridgeColors.forestTeal,
          foregroundColor: Colors.white,
          minimumSize: const Size(0, 46),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: BookBridgeColors.inkPrimary,
          side: const BorderSide(color: BookBridgeColors.paperBorder),
          minimumSize: const Size(0, 44),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: Colors.white,
        selectedColor: BookBridgeColors.forestTealLight,
        side: const BorderSide(color: BookBridgeColors.paperBorder),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        labelStyle: const TextStyle(
          fontSize: 12.5,
          fontWeight: FontWeight.w600,
          color: BookBridgeColors.inkPrimary,
        ),
      ),
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
          TargetPlatform.iOS: FadeForwardsPageTransitionsBuilder(),
        },
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: BookBridgeColors.paperBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: BookBridgeColors.paperBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: BookBridgeColors.forestTeal, width: 1.6),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        indicatorColor: BookBridgeColors.forestTealLight,
        labelTextStyle: WidgetStateProperty.all(
          const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}
