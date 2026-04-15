import 'dart:math';
import 'package:flutter/material.dart';

class HoneycombPainter extends CustomPainter {
  final Color color;
  final double hexSize;
  final double opacity;

  HoneycombPainter({
    this.color = Colors.white,
    this.hexSize = 30.0,
    this.opacity = 0.06,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color.withValues(alpha: opacity)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0;

    final double w = hexSize * 1.5;
    final double h = hexSize * sqrt(3);

    for (double y = -h; y < size.height + h; y += h) {
      for (double x = -w; x < size.width + w; x += w * 2) {
        _drawHex(canvas, Offset(x, y), hexSize, paint);
        _drawHex(canvas, Offset(x + w, y + h / 2), hexSize, paint);
      }
    }
  }

  void _drawHex(Canvas canvas, Offset center, double size, Paint paint) {
    final path = Path();
    for (int i = 0; i < 6; i++) {
      final angle = (60.0 * i - 30.0) * pi / 180.0;
      final point = Offset(
        center.dx + size * cos(angle),
        center.dy + size * sin(angle),
      );
      if (i == 0) {
        path.moveTo(point.dx, point.dy);
      } else {
        path.lineTo(point.dx, point.dy);
      }
    }
    path.close();
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant HoneycombPainter oldDelegate) =>
      color != oldDelegate.color ||
      hexSize != oldDelegate.hexSize ||
      opacity != oldDelegate.opacity;
}
