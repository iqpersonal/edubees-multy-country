import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../core/theme/premium_theme.dart';

class PremiumCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry? padding;
  final int animationIndex;
  final VoidCallback? onTap;
  final double? width;

  const PremiumCard({
    super.key,
    required this.child,
    this.padding,
    this.animationIndex = 0,
    this.onTap,
    this.width,
  });

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final card = GestureDetector(
      onTap: onTap,
      child: Container(
        width: width,
        padding: padding ?? const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF2D2D2D) : Colors.white,
          borderRadius: BorderRadius.circular(premium.cardRadius),
          boxShadow: [
            if (!isDark) premium.softShadow,
          ],
        ),
        child: child,
      ),
    );

    if (animationIndex >= 0) {
      return card
          .animate()
          .fadeIn(
            duration: 500.ms,
            delay: (100 + animationIndex * 100).ms,
          )
          .slideY(
            begin: 0.05,
            end: 0,
            duration: 500.ms,
            delay: (100 + animationIndex * 100).ms,
            curve: Curves.easeOutCubic,
          );
    }

    return card;
  }
}
