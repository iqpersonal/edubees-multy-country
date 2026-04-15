import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';

class CommunityListScreen extends StatefulWidget {
  const CommunityListScreen({super.key});
  @override
  State<CommunityListScreen> createState() => _CommunityListScreenState();
}

class _CommunityListScreenState extends State<CommunityListScreen> {
  List<Map<String, dynamic>> _communities = [];
  bool _loading = true;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    try {
      final snap = await FirebaseFirestore.instance.collection('communities')
          .where('status', isEqualTo: 'active').orderBy('createdAt', descending: true).get();
      setState(() {
        _communities = snap.docs.map((d) => {'id': d.id, ...d.data()}).toList();
        _loading = false;
      });
    } catch (e) { setState(() => _loading = false); }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(title: Text('Communities', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : _communities.isEmpty
              ? Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Icon(Icons.groups_outlined, size: 56, color: premium.deepTeal.withValues(alpha: 0.3)),
                  const SizedBox(height: 16),
                  Text('No communities yet', style: GoogleFonts.inter(fontSize: 16, color: AppColors.textSecondary)),
                ]))
              : RefreshIndicator(onRefresh: _load,
                  child: ListView.builder(padding: const EdgeInsets.all(16), itemCount: _communities.length,
                    itemBuilder: (context, i) {
                      final c = _communities[i];
                      return Padding(padding: const EdgeInsets.only(bottom: 12), child: PremiumCard(
                        child: InkWell(onTap: () => context.push('/community/${c['id']}'),
                          borderRadius: BorderRadius.circular(premium.cardRadius),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Container(height: 80,
                              decoration: BoxDecoration(
                                gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight,
                                    colors: [premium.deepCharcoal, premium.deepTeal]),
                                borderRadius: BorderRadius.only(topLeft: Radius.circular(premium.cardRadius), topRight: Radius.circular(premium.cardRadius))),
                              child: Stack(children: [
                                Positioned.fill(child: CustomPaint(painter: HoneycombPainter(color: Colors.white.withValues(alpha: 0.06), hexSize: 20))),
                                Center(child: Icon(Icons.groups_rounded, size: 32, color: Colors.white.withValues(alpha: 0.5))),
                              ])),
                            Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Row(children: [
                                Expanded(child: Text(c['name'] ?? '', style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w600, color: premium.deepCharcoal))),
                                if (c['type'] == 'paid') Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(color: premium.honeyGold.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(12)),
                                  child: Text('PRO', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w700, color: premium.honeyGold))),
                              ]),
                              if ((c['description'] ?? '').isNotEmpty) ...[const SizedBox(height: 4),
                                Text(c['description'], maxLines: 2, overflow: TextOverflow.ellipsis, style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary))],
                              const SizedBox(height: 8),
                              Row(children: [
                                Icon(Icons.people_outline, size: 14, color: AppColors.textSecondary),
                                const SizedBox(width: 4),
                                Text('${c['memberCount'] ?? 0} members', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
                                const SizedBox(width: 16),
                                Icon(Icons.article_outlined, size: 14, color: AppColors.textSecondary),
                                const SizedBox(width: 4),
                                Text('${c['postCount'] ?? 0} posts', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
                              ]),
                            ])),
                          ])),
                      )).animate().fadeIn(duration: 300.ms).slideY(begin: 0.05, end: 0);
                    })),
    );
  }
}
