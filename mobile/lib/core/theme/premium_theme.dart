import 'dart:ui';
import 'package:flutter/material.dart';

class EduBeesPremiumTheme extends ThemeExtension<EduBeesPremiumTheme> {
  final Color deepCharcoal;
  final Color deepTeal;
  final Color honeyGold;
  final Color softIvory;
  final double cardRadius;
  final double tileRadius;
  final Color glassBg;
  final Color glassBorder;

  const EduBeesPremiumTheme({
    required this.deepCharcoal,
    required this.deepTeal,
    required this.honeyGold,
    required this.softIvory,
    required this.cardRadius,
    required this.tileRadius,
    required this.glassBg,
    required this.glassBorder,
  });

  static const light = EduBeesPremiumTheme(
    deepCharcoal: Color(0xFF1A1A1B),
    deepTeal: Color(0xFF1A88A1),
    honeyGold: Color(0xFFD4AF37),
    softIvory: Color(0xFFF8F9FA),
    cardRadius: 24.0,
    tileRadius: 12.0,
    glassBg: Color(0x33FFFFFF),
    glassBorder: Color(0x55FFFFFF),
  );

  static const dark = EduBeesPremiumTheme(
    deepCharcoal: Color(0xFF1A1A1B),
    deepTeal: Color(0xFF1A88A1),
    honeyGold: Color(0xFFD4AF37),
    softIvory: Color(0xFF1E1E1E),
    cardRadius: 24.0,
    tileRadius: 12.0,
    glassBg: Color(0x22FFFFFF),
    glassBorder: Color(0x33FFFFFF),
  );

  LinearGradient get headerGradient => LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [deepTeal, deepCharcoal],
      );

  BoxShadow get softShadow => BoxShadow(
        color: Colors.black.withValues(alpha: 0.05),
        blurRadius: 30,
        offset: const Offset(0, 4),
      );

  @override
  EduBeesPremiumTheme copyWith({
    Color? deepCharcoal,
    Color? deepTeal,
    Color? honeyGold,
    Color? softIvory,
    double? cardRadius,
    double? tileRadius,
    Color? glassBg,
    Color? glassBorder,
  }) {
    return EduBeesPremiumTheme(
      deepCharcoal: deepCharcoal ?? this.deepCharcoal,
      deepTeal: deepTeal ?? this.deepTeal,
      honeyGold: honeyGold ?? this.honeyGold,
      softIvory: softIvory ?? this.softIvory,
      cardRadius: cardRadius ?? this.cardRadius,
      tileRadius: tileRadius ?? this.tileRadius,
      glassBg: glassBg ?? this.glassBg,
      glassBorder: glassBorder ?? this.glassBorder,
    );
  }

  @override
  EduBeesPremiumTheme lerp(covariant ThemeExtension<EduBeesPremiumTheme>? other, double t) {
    if (other is! EduBeesPremiumTheme) return this;
    return EduBeesPremiumTheme(
      deepCharcoal: Color.lerp(deepCharcoal, other.deepCharcoal, t)!,
      deepTeal: Color.lerp(deepTeal, other.deepTeal, t)!,
      honeyGold: Color.lerp(honeyGold, other.honeyGold, t)!,
      softIvory: Color.lerp(softIvory, other.softIvory, t)!,
      cardRadius: lerpDouble(cardRadius, other.cardRadius, t)!,
      tileRadius: lerpDouble(tileRadius, other.tileRadius, t)!,
      glassBg: Color.lerp(glassBg, other.glassBg, t)!,
      glassBorder: Color.lerp(glassBorder, other.glassBorder, t)!,
    );
  }
}
