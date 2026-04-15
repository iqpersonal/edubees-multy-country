import 'dart:ui';
import 'package:flutter/material.dart';
import '../../core/theme/premium_theme.dart';

class GlassmorphismContainer extends StatelessWidget {
  final Widget child;
  final double? borderRadius;
  final double blurSigma;
  final EdgeInsetsGeometry? padding;
  final double? width;
  final double? height;

  const GlassmorphismContainer({
    super.key,
    required this.child,
    this.borderRadius,
    this.blurSigma = 12.0,
    this.padding,
    this.width,
    this.height,
  });

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final radius = borderRadius ?? premium.cardRadius;

    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: blurSigma, sigmaY: blurSigma),
        child: Container(
          width: width,
          height: height,
          padding: padding ?? const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: premium.glassBg,
            borderRadius: BorderRadius.circular(radius),
            border: Border.all(color: premium.glassBorder, width: 1),
          ),
          child: child,
        ),
      ),
    );
  }
}
