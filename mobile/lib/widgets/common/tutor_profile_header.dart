import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/premium_theme.dart';

class TutorProfileHeader extends StatelessWidget {
  final String? avatarUrl;
  final String name;
  final String badgeLabel;
  final double rating;
  final int reviewCount;

  const TutorProfileHeader({
    super.key,
    this.avatarUrl,
    required this.name,
    this.badgeLabel = 'Founding Faculty',
    this.rating = 4.9,
    this.reviewCount = 1200,
  });

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;

    return Column(
      children: [
        Container(
          padding: const EdgeInsets.all(3),
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.all(color: premium.honeyGold, width: 3),
          ),
          child: CircleAvatar(
            radius: 48,
            backgroundColor: premium.deepTeal.withValues(alpha: 0.1),
            backgroundImage:
                avatarUrl != null ? NetworkImage(avatarUrl!) : null,
            child: avatarUrl == null
                ? Text(
                    name.isNotEmpty ? name[0].toUpperCase() : '?',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 36,
                      fontWeight: FontWeight.w700,
                      color: premium.deepTeal,
                    ),
                  )
                : null,
          ),
        ),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          mainAxisSize: MainAxisSize.min,
          children: [
            Flexible(
              child: Text(
                name,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 22,
                  fontWeight: FontWeight.w700,
                  color: premium.deepCharcoal,
                  letterSpacing: -0.01,
                ),
                overflow: TextOverflow.ellipsis,
              ),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: premium.honeyGold,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Text(
                badgeLabel,
                style: GoogleFonts.inter(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: Colors.white,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            ...List.generate(5, (i) {
              if (i < rating.floor()) {
                return Icon(Icons.star_rounded,
                    size: 20, color: premium.honeyGold);
              } else if (i < rating.ceil() && rating % 1 != 0) {
                return Icon(Icons.star_half_rounded,
                    size: 20, color: premium.honeyGold);
              }
              return Icon(Icons.star_outline_rounded,
                  size: 20, color: premium.honeyGold);
            }),
            const SizedBox(width: 8),
            Text(
              rating.toStringAsFixed(1),
              style: GoogleFonts.inter(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: premium.deepCharcoal,
              ),
            ),
            const SizedBox(width: 6),
            Text(
              'Avg. Rating (${_fmtCount(reviewCount)} Reviews)',
              style: GoogleFonts.inter(
                fontSize: 13,
                color: Colors.grey[600],
              ),
            ),
          ],
        ),
      ],
    );
  }

  static String _fmtCount(int count) {
    if (count >= 1000) {
      final str = count.toString();
      final buf = StringBuffer();
      for (int i = 0; i < str.length; i++) {
        if (i > 0 && (str.length - i) % 3 == 0) buf.write(',');
        buf.write(str[i]);
      }
      return buf.toString();
    }
    return count.toString();
  }
}
