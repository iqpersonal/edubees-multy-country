import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class WorkshopListScreen extends ConsumerStatefulWidget {
  const WorkshopListScreen({super.key});
  @override
  ConsumerState<WorkshopListScreen> createState() => _WorkshopListScreenState();
}

class _WorkshopListScreenState extends ConsumerState<WorkshopListScreen> {
  List<Map<String, dynamic>> _workshops = [];
  bool _loading = true;
  String _filter = 'upcoming';

  @override
  void initState() { super.initState(); _loadWorkshops(); }

  Future<void> _loadWorkshops() async {
    setState(() => _loading = true);
    // TODO: call API /workshops?status=scheduled or live
    await Future.delayed(const Duration(milliseconds: 500));
    setState(() { _workshops = []; _loading = false; });
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(title: Text('Workshops', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal),
      body: Column(children: [
        Padding(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: Row(children: ['upcoming', 'live', 'past'].map((f) {
            final selected = _filter == f;
            return Padding(padding: const EdgeInsets.only(right: 8), child: FilterChip(
              label: Text('${f[0].toUpperCase()}${f.substring(1)}'),
              selected: selected,
              onSelected: (_) { setState(() => _filter = f); _loadWorkshops(); },
              selectedColor: premium.deepTeal, checkmarkColor: Colors.white,
              labelStyle: GoogleFonts.inter(fontSize: 13, color: selected ? Colors.white : premium.deepCharcoal),
              side: BorderSide(color: selected ? premium.deepTeal : Colors.grey.shade300),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
            ));
          }).toList())),
        Expanded(child: _loading
            ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
            : _workshops.isEmpty
                ? Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Icon(Icons.event_outlined, size: 56, color: premium.deepTeal.withValues(alpha: 0.3)),
                    const SizedBox(height: 12),
                    Text('No workshops found', style: GoogleFonts.inter(color: AppColors.textSecondary)),
                  ]))
                : RefreshIndicator(onRefresh: _loadWorkshops,
                    child: ListView.builder(padding: const EdgeInsets.all(16), itemCount: _workshops.length,
                      itemBuilder: (ctx, i) => _WorkshopCard(workshop: _workshops[i], onTap: () => context.push('/workshop/${_workshops[i]['id']}'))))),
      ]),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push('/workshop/create'),
        icon: const Icon(Icons.add), label: Text('Create', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal),
    );
  }
}

class _WorkshopCard extends StatelessWidget {
  final Map<String, dynamic> workshop;
  final VoidCallback onTap;
  const _WorkshopCard({required this.workshop, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final dateStr = workshop['scheduledAt'] != null
        ? DateFormat('MMM d, y \u2022 h:mm a').format(DateTime.parse(workshop['scheduledAt'])) : 'TBD';
    final status = workshop['status'] ?? 'scheduled';
    return Padding(padding: const EdgeInsets.only(bottom: 12), child: PremiumCard(
      child: InkWell(onTap: onTap, borderRadius: BorderRadius.circular(premium.cardRadius),
        child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(child: Text(workshop['title'] ?? 'Untitled', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepCharcoal))),
            _StatusBadge(status: status),
          ]),
          const SizedBox(height: 8),
          Row(children: [
            Icon(Icons.calendar_today, size: 14, color: AppColors.textSecondary),
            const SizedBox(width: 4),
            Text(dateStr, style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
            const Spacer(),
            Icon(Icons.people, size: 14, color: AppColors.textSecondary),
            const SizedBox(width: 4),
            Text('${workshop['registeredCount'] ?? 0}/${workshop['maxAttendees'] ?? 0}', style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
          ]),
          if (workshop['price'] != null && workshop['price'] > 0) ...[const SizedBox(height: 4),
            Text('${workshop['currency'] ?? 'INR'} ${workshop['price']}', style: GoogleFonts.plusJakartaSans(color: premium.deepTeal, fontWeight: FontWeight.w600))],
        ])))
    )).animate().fadeIn(duration: 300.ms).slideY(begin: 0.05, end: 0);
  }
}

class _StatusBadge extends StatelessWidget {
  final String status;
  const _StatusBadge({required this.status});
  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    Color bg;
    switch (status) {
      case 'live': bg = Colors.red; break;
      case 'completed': bg = Colors.grey; break;
      case 'cancelled': bg = Colors.orange; break;
      default: bg = premium.deepTeal;
    }
    return Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(color: bg.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(12)),
      child: Text(status.toUpperCase(), style: GoogleFonts.inter(color: bg, fontSize: 11, fontWeight: FontWeight.w700)));
  }
}
