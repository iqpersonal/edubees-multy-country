import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/premium_theme.dart';
import 'glassmorphism_container.dart';

class StatTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final String? emoji;
  final int animationIndex;

  const StatTile({
    super.key,
    required this.icon,
    required this.label,
    required this.value,
    this.emoji,
    this.animationIndex = 0,
  });

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;

    return GlassmorphismContainer(
      borderRadius: premium.tileRadius,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: Colors.white.withValues(alpha: 0.9), size: 20),
              if (emoji != null) ...[
                const SizedBox(width: 6),
                Text(emoji!, style: const TextStyle(fontSize: 18)),
              ],
            ],
          ),
          const SizedBox(height: 12),
          Text(
            value,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 24,
              fontWeight: FontWeight.w700,
              color: Colors.white,
              letterSpacing: -0.01,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            label,
            style: GoogleFonts.inter(
              fontSize: 13,
              color: Colors.white.withValues(alpha: 0.7),
            ),
          ),
        ],
      ),
    )
        .animate()
        .fadeIn(
          duration: 600.ms,
          delay: (200 + animationIndex * 200).ms,
        )
        .slideY(
          begin: 0.1,
          end: 0,
          duration: 600.ms,
          delay: (200 + animationIndex * 200).ms,
          curve: Curves.easeOutCubic,
        );
  }
}
