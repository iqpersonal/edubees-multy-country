import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';

class WorkshopDetailScreen extends ConsumerStatefulWidget {
  final String workshopId;
  const WorkshopDetailScreen({super.key, required this.workshopId});
  @override
  ConsumerState<WorkshopDetailScreen> createState() => _WorkshopDetailScreenState();
}

class _WorkshopDetailScreenState extends ConsumerState<WorkshopDetailScreen> {
  Map<String, dynamic>? _workshop;
  bool _loading = true;
  bool _registered = false;
  bool _registering = false;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    // TODO: fetch workshop + check registration
    await Future.delayed(const Duration(milliseconds: 500));
    setState(() => _loading = false);
  }

  Future<void> _register() async {
    setState(() => _registering = true);
    // TODO: POST /workshops/:id/register
    await Future.delayed(const Duration(milliseconds: 500));
    setState(() { _registered = true; _registering = false; });
  }

  Future<void> _cancelRegistration() async {
    setState(() => _registering = true);
    // TODO: DELETE /workshops/:id/register
    await Future.delayed(const Duration(milliseconds: 500));
    setState(() { _registered = false; _registering = false; });
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    if (_loading) return Scaffold(backgroundColor: premium.softIvory, body: Center(child: CircularProgressIndicator(color: premium.deepTeal)));
    if (_workshop == null) return Scaffold(backgroundColor: premium.softIvory, appBar: AppBar(backgroundColor: Colors.transparent, elevation: 0),
        body: Center(child: Text('Workshop not found', style: GoogleFonts.inter(color: AppColors.textSecondary))));

    final ws = _workshop!;
    final status = ws['status'] ?? 'scheduled';
    final isLive = status == 'live';
    final dateStr = ws['scheduledAt'] != null ? DateFormat('EEEE, MMM d, y \u2022 h:mm a').format(DateTime.parse(ws['scheduledAt'])) : 'TBD';

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: CustomScrollView(slivers: [
        SliverAppBar(expandedHeight: 220, pinned: true, backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
          actions: [
            if (isLive) Padding(padding: const EdgeInsets.only(right: 12), child: Chip(
              label: Text('LIVE', style: GoogleFonts.inter(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700)),
              backgroundColor: Colors.red, side: BorderSide.none)),
          ],
          flexibleSpace: FlexibleSpaceBar(
            background: ws['coverImage'] != null
                ? Image.network(ws['coverImage'], fit: BoxFit.cover)
                : Container(
                    decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [premium.deepCharcoal, premium.deepTeal])),
                    child: CustomPaint(painter: HoneycombPainter(color: Colors.white.withValues(alpha: 0.06), hexSize: 30)),
                  ),
          ),
        ),
        SliverPadding(padding: const EdgeInsets.all(24), sliver: SliverList(delegate: SliverChildListDelegate([
          Text(ws['title'] ?? '', style: GoogleFonts.plusJakartaSans(fontSize: 22, fontWeight: FontWeight.w700, color: premium.deepCharcoal))
              .animate().fadeIn(duration: 400.ms),
          const SizedBox(height: 8),
          Row(children: [
            Icon(Icons.person, size: 16, color: AppColors.textSecondary),
            const SizedBox(width: 4),
            Text(ws['creatorName'] ?? 'Unknown', style: GoogleFonts.inter(color: AppColors.textSecondary)),
          ]),
          const SizedBox(height: 16),
          Wrap(spacing: 16, runSpacing: 8, children: [
            _InfoChip(icon: Icons.calendar_today, label: dateStr),
            _InfoChip(icon: Icons.timer, label: '${ws['duration'] ?? 60} min'),
            _InfoChip(icon: Icons.people, label: '${ws['registeredCount'] ?? 0}/${ws['maxAttendees'] ?? 0}'),
            if (ws['level'] != null) _InfoChip(icon: Icons.signal_cellular_alt, label: ws['level']),
          ]),
          const SizedBox(height: 16),
          if (ws['price'] != null && ws['price'] > 0)
            Text('${ws['currency'] ?? 'INR'} ${ws['price']}', style: GoogleFonts.plusJakartaSans(fontSize: 24, fontWeight: FontWeight.w700, color: premium.deepTeal))
          else
            Text('FREE', style: GoogleFonts.plusJakartaSans(fontSize: 24, fontWeight: FontWeight.w700, color: Colors.green)),
          const SizedBox(height: 16),
          Text('About', style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 8),
          PremiumCard(child: Padding(padding: const EdgeInsets.all(16),
            child: Text(ws['description'] ?? 'No description.', style: GoogleFonts.inter(height: 1.5, color: premium.deepCharcoal)))),
          if (ws['tags'] != null && (ws['tags'] as List).isNotEmpty) ...[
            const SizedBox(height: 12),
            Wrap(spacing: 8, children: (ws['tags'] as List).map<Widget>((t) =>
              Chip(label: Text(t, style: GoogleFonts.inter(fontSize: 12, color: premium.deepTeal)),
                side: BorderSide(color: premium.deepTeal.withValues(alpha: 0.3)),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)))).toList()),
          ],
          if (status == 'completed' && ws['recordingUrl'] != null) ...[
            const SizedBox(height: 20),
            SizedBox(width: double.infinity, height: 48, child: ElevatedButton.icon(
              onPressed: () { /* TODO: play recording */ },
              icon: const Icon(Icons.play_circle_fill), label: Text('Watch Recording', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
              style: ElevatedButton.styleFrom(backgroundColor: premium.deepTeal, foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))))),
          ],
          const SizedBox(height: 80),
        ]))),
      ]),
      bottomNavigationBar: _buildBottomBar(premium, status),
    );
  }

  Widget? _buildBottomBar(EduBeesPremiumTheme premium, String status) {
    if (status == 'cancelled' || status == 'completed') return null;
    return Container(
      padding: EdgeInsets.only(left: 24, right: 24, top: 16, bottom: MediaQuery.of(context).padding.bottom + 16),
      decoration: BoxDecoration(color: Colors.white,
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 20, offset: const Offset(0, -4))]),
      child: Row(children: [
        if (_registered && status == 'live')
          Expanded(child: ElevatedButton.icon(
            onPressed: () => context.push('/workshop/${widget.workshopId}/live'),
            icon: const Icon(Icons.videocam), label: Text('Join Live', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white,
              minimumSize: const Size(0, 48), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)))))
        else if (_registered)
          Expanded(child: OutlinedButton(
            onPressed: _registering ? null : _cancelRegistration,
            style: OutlinedButton.styleFrom(foregroundColor: premium.deepCharcoal, side: BorderSide(color: premium.deepTeal),
              minimumSize: const Size(0, 48), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: _registering ? SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: premium.deepTeal))
                : Text('Cancel Registration', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600))))
        else
          Expanded(child: ElevatedButton(
            onPressed: _registering ? null : _register,
            style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
              minimumSize: const Size(0, 48), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: _registering ? SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: premium.deepCharcoal))
                : Text('Register Now', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)))),
      ]),
    );
  }
}

class _InfoChip extends StatelessWidget {
  final IconData icon;
  final String label;
  const _InfoChip({required this.icon, required this.label});
  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Row(mainAxisSize: MainAxisSize.min, children: [
      Icon(icon, size: 14, color: premium.deepTeal),
      const SizedBox(width: 4),
      Text(label, style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
    ]);
  }
}
