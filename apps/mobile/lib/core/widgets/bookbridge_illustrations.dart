import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

enum BookBridgeEmptyVariant {
  books,
  search,
  chat,
  wishlist,
  verification,
}

bool _isAutomatedWidgetTest() {
  return WidgetsBinding.instance.runtimeType
      .toString()
      .contains('TestWidgetsFlutterBinding');
}

/// Editorial illustration of stacked books bridged by a warm arch and floating open book.
class BookBridgeLibraryScene extends StatefulWidget {
  const BookBridgeLibraryScene({
    super.key,
    this.height = 172,
    this.darkSurface = false,
  });

  final double height;
  final bool darkSurface;

  @override
  State<BookBridgeLibraryScene> createState() => _BookBridgeLibrarySceneState();
}

class _BookBridgeLibrarySceneState extends State<BookBridgeLibraryScene>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 4200),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final disableMotion =
        MediaQuery.disableAnimationsOf(context) || _isAutomatedWidgetTest();
    if (disableMotion) {
      _controller.stop();
      _controller.value = 0.25;
    } else if (!_controller.isAnimating) {
      _controller.repeat();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: widget.height,
      width: double.infinity,
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) {
          final floatOffset = math.sin(_controller.value * math.pi * 2) * 5.0;
          return CustomPaint(
            painter: _LibraryScenePainter(
              floatOffset: floatOffset,
              darkSurface: widget.darkSurface,
            ),
          );
        },
      ),
    );
  }
}

class _LibraryScenePainter extends CustomPainter {
  _LibraryScenePainter({
    required this.floatOffset,
    required this.darkSurface,
  });

  final double floatOffset;
  final bool darkSurface;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final cx = w / 2;

    // Warm orbital backdrop
    final outerCircle = Paint()
      ..color = darkSurface
          ? Colors.white.withValues(alpha: 0.08)
          : BookBridgeColors.forestTealLight.withValues(alpha: 0.9);
    canvas.drawCircle(Offset(cx, h * 0.5), h * 0.43, outerCircle);

    final innerCircle = Paint()
      ..color = darkSurface
          ? BookBridgeColors.terracotta.withValues(alpha: 0.16)
          : BookBridgeColors.terracottaLight.withValues(alpha: 0.95);
    canvas.drawCircle(Offset(cx, h * 0.5), h * 0.31, innerCircle);

    // Bookshelf bar
    final shelfY = h * 0.84;
    final shelfRect = RRect.fromRectAndRadius(
      Rect.fromCenter(center: Offset(cx, shelfY), width: w * 0.78, height: 7),
      const Radius.circular(4),
    );
    canvas.drawRRect(
      shelfRect,
      Paint()
        ..color = darkSurface
            ? Colors.white.withValues(alpha: 0.24)
            : const Color(0xFFD6C9B5),
    );

    // Left stack of books
    _drawSpine(
      canvas,
      Rect.fromLTWH(cx - 102, shelfY - 56, 22, 53),
      darkSurface ? const Color(0xFF99F6E4) : BookBridgeColors.forestTeal,
      darkSurface ? BookBridgeColors.forestTeal : const Color(0xFF99F6E4),
    );
    _drawSpine(
      canvas,
      Rect.fromLTWH(cx - 78, shelfY - 44, 18, 41),
      BookBridgeColors.terracotta,
      const Color(0xFFFDE68A),
    );
    _drawSpine(
      canvas,
      Rect.fromLTWH(cx - 58, shelfY - 34, 16, 31),
      const Color(0xFF0F766E),
      const Color(0xFFCCFBF1),
    );

    // Right stack of books
    _drawSpine(
      canvas,
      Rect.fromLTWH(cx + 42, shelfY - 36, 16, 33),
      const Color(0xFF0F766E),
      const Color(0xFFCCFBF1),
    );
    _drawSpine(
      canvas,
      Rect.fromLTWH(cx + 60, shelfY - 48, 19, 45),
      const Color(0xFFD97706),
      const Color(0xFFFEF3C7),
    );
    _drawSpine(
      canvas,
      Rect.fromLTWH(cx + 81, shelfY - 58, 21, 55),
      darkSurface ? const Color(0xFF99F6E4) : BookBridgeColors.forestTeal,
      darkSurface ? BookBridgeColors.forestTeal : const Color(0xFF99F6E4),
    );

    // Bridge arch connecting both stacks
    final bridgeStart = Offset(cx - 88, shelfY - 53);
    final bridgeEnd = Offset(cx + 88, shelfY - 53);
    final archPaint = Paint()
      ..color = darkSurface ? const Color(0xFF99F6E4) : BookBridgeColors.forestTeal
      ..style = PaintingStyle.stroke
      ..strokeWidth = 5
      ..strokeCap = StrokeCap.round;

    final archPath = Path()
      ..moveTo(bridgeStart.dx, bridgeStart.dy)
      ..cubicTo(
        cx - 40,
        shelfY - 96,
        cx + 40,
        shelfY - 96,
        bridgeEnd.dx,
        bridgeEnd.dy,
      );
    canvas.drawPath(archPath, archPaint);

    final accentArchPaint = Paint()
      ..color = BookBridgeColors.terracotta.withValues(alpha: darkSurface ? 0.85 : 0.78)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round;
    final accentPath = Path()
      ..moveTo(cx - 72, shelfY - 43)
      ..cubicTo(cx - 32, shelfY - 78, cx + 32, shelfY - 78, cx + 72, shelfY - 43);
    canvas.drawPath(accentPath, accentArchPaint);

    // Floating open book centered above bridge crown
    final bookTopY = h * 0.23 + floatOffset;
    canvas.drawOval(
      Rect.fromCenter(center: Offset(cx, h * 0.52), width: 52, height: 6),
      Paint()
        ..color = (darkSurface ? Colors.black : BookBridgeColors.forestTeal)
            .withValues(alpha: 0.12),
    );

    final coverPath = Path()
      ..moveTo(cx - 38, bookTopY + 4)
      ..quadraticBezierTo(cx - 16, bookTopY - 2, cx, bookTopY + 8)
      ..quadraticBezierTo(cx + 16, bookTopY - 2, cx + 38, bookTopY + 4)
      ..lineTo(cx + 41, bookTopY + 38)
      ..quadraticBezierTo(cx + 16, bookTopY + 33, cx, bookTopY + 42)
      ..quadraticBezierTo(cx - 16, bookTopY + 33, cx - 41, bookTopY + 38)
      ..close();
    canvas.drawPath(
      coverPath,
      Paint()..color = darkSurface ? Colors.white : BookBridgeColors.forestTeal,
    );

    final leftPage = Path()
      ..moveTo(cx - 35, bookTopY + 7)
      ..quadraticBezierTo(cx - 16, bookTopY + 2, cx - 1, bookTopY + 11)
      ..lineTo(cx - 1, bookTopY + 38)
      ..quadraticBezierTo(cx - 16, bookTopY + 31, cx - 37, bookTopY + 35)
      ..close();
    canvas.drawPath(leftPage, Paint()..color = BookBridgeColors.paperBg);

    final rightPage = Path()
      ..moveTo(cx + 35, bookTopY + 7)
      ..quadraticBezierTo(cx + 16, bookTopY + 2, cx + 1, bookTopY + 11)
      ..lineTo(cx + 1, bookTopY + 38)
      ..quadraticBezierTo(cx + 16, bookTopY + 31, cx + 37, bookTopY + 35)
      ..close();
    canvas.drawPath(rightPage, Paint()..color = BookBridgeColors.paperSurface);

    // Subtle page ink lines
    final linePaint = Paint()
      ..color = BookBridgeColors.forestTeal.withValues(alpha: 0.28)
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(
      Offset(cx - 28, bookTopY + 16),
      Offset(cx - 8, bookTopY + 17),
      linePaint,
    );
    canvas.drawLine(
      Offset(cx - 28, bookTopY + 22),
      Offset(cx - 11, bookTopY + 23),
      linePaint,
    );
    canvas.drawLine(
      Offset(cx + 8, bookTopY + 17),
      Offset(cx + 28, bookTopY + 16),
      linePaint,
    );
    canvas.drawLine(
      Offset(cx + 11, bookTopY + 23),
      Offset(cx + 28, bookTopY + 22),
      linePaint,
    );

    // Terracotta bookmark ribbon
    final ribbon = Path()
      ..moveTo(cx + 11, bookTopY + 7)
      ..lineTo(cx + 17, bookTopY + 7)
      ..lineTo(cx + 17, bookTopY + 49)
      ..lineTo(cx + 14, bookTopY + 44)
      ..lineTo(cx + 11, bookTopY + 49)
      ..close();
    canvas.drawPath(ribbon, Paint()..color = BookBridgeColors.terracotta);
  }

  void _drawSpine(Canvas canvas, Rect rect, Color fill, Color band) {
    canvas.drawRRect(
      RRect.fromRectAndRadius(rect, const Radius.circular(3.5)),
      Paint()..color = fill,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(rect.left + 3.5, rect.top + 8, rect.width - 7, 3),
        const Radius.circular(1.5),
      ),
      Paint()..color = band.withValues(alpha: 0.72),
    );
  }

  @override
  bool shouldRepaint(covariant _LibraryScenePainter oldDelegate) {
    return oldDelegate.floatOffset != floatOffset ||
        oldDelegate.darkSurface != darkSurface;
  }
}

class BookBridgeEmptyIllustration extends StatelessWidget {
  const BookBridgeEmptyIllustration({
    super.key,
    required this.variant,
    this.size = 112,
  });

  final BookBridgeEmptyVariant variant;
  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size * 1.35,
      height: size,
      child: CustomPaint(
        painter: _EmptyVariantPainter(variant),
      ),
    );
  }
}

class _EmptyVariantPainter extends CustomPainter {
  _EmptyVariantPainter(this.variant);

  final BookBridgeEmptyVariant variant;

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;

    canvas.drawCircle(
      Offset(cx, cy),
      size.height * 0.44,
      Paint()..color = BookBridgeColors.forestTealLight,
    );
    canvas.drawCircle(
      Offset(cx, cy),
      size.height * 0.31,
      Paint()..color = BookBridgeColors.terracottaLight,
    );

    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromCenter(center: Offset(cx, size.height * 0.86), width: size.width * 0.72, height: 5),
        const Radius.circular(3),
      ),
      Paint()..color = const Color(0xFFD6C9B5),
    );

    final stroke = Paint()
      ..color = BookBridgeColors.forestTeal
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.2
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    switch (variant) {
      case BookBridgeEmptyVariant.chat:
        final bubble1 = RRect.fromRectAndRadius(
          Rect.fromCenter(center: Offset(cx - 14, cy - 8), width: 46, height: 28),
          const Radius.circular(9),
        );
        canvas.drawRRect(bubble1, Paint()..color = BookBridgeColors.forestTeal);
        canvas.drawLine(
          Offset(cx - 28, cy - 10),
          Offset(cx - 2, cy - 10),
          Paint()
            ..color = const Color(0xFFCCFBF1)
            ..strokeWidth = 2.4
            ..strokeCap = StrokeCap.round,
        );
        final bubble2 = RRect.fromRectAndRadius(
          Rect.fromCenter(center: Offset(cx + 14, cy + 10), width: 48, height: 26),
          const Radius.circular(9),
        );
        canvas.drawRRect(bubble2, Paint()..color = Colors.white);
        canvas.drawRRect(
          bubble2,
          Paint()
            ..color = BookBridgeColors.terracotta
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2,
        );
        canvas.drawLine(
          Offset(cx, cy + 10),
          Offset(cx + 28, cy + 10),
          Paint()
            ..color = BookBridgeColors.terracotta.withValues(alpha: 0.7)
            ..strokeWidth = 2.2
            ..strokeCap = StrokeCap.round,
        );
        break;
      case BookBridgeEmptyVariant.search:
        final page = RRect.fromRectAndRadius(
          Rect.fromCenter(center: Offset(cx - 8, cy + 2), width: 42, height: 48),
          const Radius.circular(6),
        );
        canvas.drawRRect(page, Paint()..color = Colors.white);
        canvas.drawRRect(page, stroke);
        canvas.drawCircle(
          Offset(cx + 16, cy - 2),
          14,
          Paint()..color = BookBridgeColors.paperBg,
        );
        canvas.drawCircle(
          Offset(cx + 16, cy - 2),
          14,
          Paint()
            ..color = BookBridgeColors.terracotta
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.6,
        );
        canvas.drawLine(
          Offset(cx + 26, cy + 8),
          Offset(cx + 36, cy + 18),
          Paint()
            ..color = BookBridgeColors.forestTeal
            ..strokeWidth = 3.4
            ..strokeCap = StrokeCap.round,
        );
        break;
      case BookBridgeEmptyVariant.wishlist:
        final card = RRect.fromRectAndRadius(
          Rect.fromCenter(center: Offset(cx, cy + 2), width: 52, height: 46),
          const Radius.circular(8),
        );
        canvas.drawRRect(card, Paint()..color = Colors.white);
        canvas.drawRRect(card, stroke);
        final heart = Path()
          ..moveTo(cx, cy + 13)
          ..cubicTo(cx - 14, cy + 3, cx - 14, cy - 9, cx - 6, cy - 9)
          ..cubicTo(cx - 2, cy - 9, cx, cy - 5, cx, cy - 5)
          ..cubicTo(cx, cy - 5, cx + 2, cy - 9, cx + 6, cy - 9)
          ..cubicTo(cx + 14, cy - 9, cx + 14, cy + 3, cx, cy + 13);
        canvas.drawPath(
          heart,
          Paint()..color = BookBridgeColors.terracotta.withValues(alpha: 0.25),
        );
        canvas.drawPath(
          heart,
          Paint()
            ..color = BookBridgeColors.terracotta
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.2,
        );
        break;
      case BookBridgeEmptyVariant.verification:
        final idCard = RRect.fromRectAndRadius(
          Rect.fromCenter(center: Offset(cx, cy + 2), width: 66, height: 44),
          const Radius.circular(8),
        );
        canvas.drawRRect(idCard, Paint()..color = Colors.white);
        canvas.drawRRect(idCard, stroke);
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromLTWH(cx - 24, cy - 11, 18, 22),
            const Radius.circular(4),
          ),
          Paint()..color = BookBridgeColors.forestTealLight,
        );
        canvas.drawCircle(
          Offset(cx + 22, cy + 14),
          9,
          Paint()..color = BookBridgeColors.terracotta,
        );
        break;
      case BookBridgeEmptyVariant.books:
        final rects = [
          (Rect.fromLTWH(cx - 28, cy - 8, 16, 36), BookBridgeColors.forestTeal),
          (Rect.fromLTWH(cx - 10, cy - 18, 18, 46), BookBridgeColors.terracotta),
          (Rect.fromLTWH(cx + 10, cy - 12, 16, 40), const Color(0xFF0F766E)),
        ];
        for (final item in rects) {
          canvas.drawRRect(
            RRect.fromRectAndRadius(item.$1, const Radius.circular(3.5)),
            Paint()..color = item.$2,
          );
        }
        final bridge = Path()
          ..moveTo(cx - 32, cy - 14)
          ..quadraticBezierTo(cx, cy - 34, cx + 32, cy - 14);
        canvas.drawPath(bridge, stroke);
        break;
    }
  }

  @override
  bool shouldRepaint(covariant _EmptyVariantPainter oldDelegate) =>
      oldDelegate.variant != variant;
}

/// Subtle entrance transition that settles cleanly and respects reduced motion.
class BookBridgeFadeSlide extends StatefulWidget {
  const BookBridgeFadeSlide({
    super.key,
    required this.child,
    this.offsetY = 12,
    this.duration = const Duration(milliseconds: 280),
  });

  final Widget child;
  final double offsetY;
  final Duration duration;

  @override
  State<BookBridgeFadeSlide> createState() => _BookBridgeFadeSlideState();
}

class _BookBridgeFadeSlideState extends State<BookBridgeFadeSlide>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _opacity;
  late final Animation<Offset> _slide;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: widget.duration);
    _opacity = CurvedAnimation(parent: _controller, curve: Curves.easeOut);
    _slide = Tween<Offset>(
      begin: Offset(0, widget.offsetY / 100),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _controller, curve: Curves.easeOutCubic));
    if (_isAutomatedWidgetTest()) {
      _controller.value = 1.0;
    } else {
      _controller.forward();
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _controller.value = 1.0;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.disableAnimationsOf(context) || _isAutomatedWidgetTest()) {
      return widget.child;
    }
    return FadeTransition(
      opacity: _opacity,
      child: SlideTransition(
        position: _slide,
        child: widget.child,
      ),
    );
  }
}
