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
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: BookBridgeColors.paperBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: BookBridgeColors.paperBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: BookBridgeColors.paperBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: const BorderSide(color: BookBridgeColors.forestTeal, width: 1.5),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: Colors.white,
        indicatorColor: BookBridgeColors.forestTealLight,
        labelTextStyle: WidgetStateProperty.all(
          const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}
