import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class MembershipScreen extends ConsumerStatefulWidget {
  const MembershipScreen({super.key});
  @override
  ConsumerState<MembershipScreen> createState() => _MembershipScreenState();
}

class _MembershipScreenState extends ConsumerState<MembershipScreen> with SingleTickerProviderStateMixin {
  late TabController _tabC;
  final List<Map<String, dynamic>> _myMemberships = [];
  final List<Map<String, dynamic>> _availablePlans = [];
  bool _loading = true;

  @override
  void initState() { super.initState(); _tabC = TabController(length: 2, vsync: this); _load(); }
  @override
  void dispose() { _tabC.dispose(); super.dispose(); }

  Future<void> _load() async {
    // TODO: GET /memberships/mine and GET /memberships/plans
    await Future.delayed(const Duration(milliseconds: 500));
    setState(() => _loading = false);
  }

  Future<void> _subscribe(String planId) async {
    // TODO: POST /memberships/subscribe/:planId
    await Future.delayed(const Duration(milliseconds: 500));
    if (mounted) { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Subscribed!'))); _load(); }
  }

  Future<void> _cancel(String membershipId) async {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final confirmed = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.cardRadius)),
      title: Text('Cancel Membership', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
      content: Text('Are you sure? You will lose access at the end of the billing period.', style: GoogleFonts.inter()),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text('No', style: GoogleFonts.inter(color: AppColors.textSecondary))),
        TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text('Yes, Cancel', style: GoogleFonts.inter(color: Colors.red, fontWeight: FontWeight.w600))),
      ]));
    if (confirmed != true) return;
    // TODO: DELETE /memberships/:membershipId
    await Future.delayed(const Duration(milliseconds: 500));
    _load();
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Memberships', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
        bottom: TabBar(controller: _tabC, indicatorColor: premium.honeyGold, labelColor: Colors.white, unselectedLabelColor: Colors.white60,
          labelStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600),
          tabs: const [Tab(text: 'My Plans'), Tab(text: 'Browse')])),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : TabBarView(controller: _tabC, children: [_buildMyMemberships(premium), _buildAvailablePlans(premium)]),
    );
  }

  Widget _buildMyMemberships(EduBeesPremiumTheme premium) {
    if (_myMemberships.isEmpty) return Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
      Icon(Icons.card_membership, size: 56, color: premium.deepTeal.withValues(alpha: 0.3)),
      const SizedBox(height: 12),
      Text('No active memberships', style: GoogleFonts.inter(color: AppColors.textSecondary)),
    ]));
    return ListView.builder(padding: const EdgeInsets.all(16), itemCount: _myMemberships.length,
      itemBuilder: (ctx, i) {
        final m = _myMemberships[i];
        final plan = m['plan'] as Map<String, dynamic>?;
        return Padding(padding: const EdgeInsets.only(bottom: 12), child: PremiumCard(
          child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Expanded(child: Text(plan?['name'] ?? 'Unknown', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 16, color: premium.deepCharcoal))),
              Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: m['status'] == 'active' ? Colors.green.withValues(alpha: 0.1) : premium.honeyGold.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(12)),
                child: Text((m['status'] ?? '').toString().toUpperCase(),
                    style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w700,
                        color: m['status'] == 'active' ? Colors.green : premium.honeyGold))),
            ]),
            if (plan != null) ...[
              const SizedBox(height: 4),
              Text('by ${plan['creatorName'] ?? 'Unknown'}', style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
              const SizedBox(height: 8),
              Text('${plan['currency'] ?? 'INR'} ${plan['price'] ?? 0} / ${plan['billingCycle'] ?? 'monthly'}',
                  style: GoogleFonts.plusJakartaSans(color: premium.deepTeal, fontWeight: FontWeight.w600)),
            ],
            if (m['status'] == 'active') ...[const SizedBox(height: 12),
              SizedBox(width: double.infinity, child: OutlinedButton(
                onPressed: () => _cancel(m['id']),
                style: OutlinedButton.styleFrom(foregroundColor: Colors.red, side: const BorderSide(color: Colors.red),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
                child: Text('Cancel Membership', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600))))],
          ]))));
      });
  }

  Widget _buildAvailablePlans(EduBeesPremiumTheme premium) {
    if (_availablePlans.isEmpty) return Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
      Icon(Icons.explore_outlined, size: 56, color: premium.deepTeal.withValues(alpha: 0.3)),
      const SizedBox(height: 12),
      Text('No plans available', style: GoogleFonts.inter(color: AppColors.textSecondary)),
    ]));
    return ListView.builder(padding: const EdgeInsets.all(16), itemCount: _availablePlans.length,
      itemBuilder: (ctx, i) {
        final p = _availablePlans[i];
        final benefits = (p['benefits'] as List?)?.cast<String>() ?? [];
        return Padding(padding: const EdgeInsets.only(bottom: 12), child: PremiumCard(
          child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(p['name'] ?? '', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 18, color: premium.deepCharcoal)),
            const SizedBox(height: 4),
            Text('by ${p['creatorName'] ?? 'Unknown'}', style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
            const SizedBox(height: 8),
            Text('${p['currency'] ?? 'INR'} ${p['price'] ?? 0} / ${p['billingCycle'] ?? 'monthly'}',
                style: GoogleFonts.plusJakartaSans(color: premium.deepTeal, fontWeight: FontWeight.w700, fontSize: 22)),
            const SizedBox(height: 8),
            Text(p['description'] ?? '', style: GoogleFonts.inter(height: 1.4, color: premium.deepCharcoal)),
            if (benefits.isNotEmpty) ...[const SizedBox(height: 8),
              ...benefits.map((b) => Padding(padding: const EdgeInsets.only(bottom: 4), child: Row(children: [
                const Icon(Icons.check_circle, size: 16, color: Colors.green), const SizedBox(width: 6),
                Expanded(child: Text(b, style: GoogleFonts.inter(fontSize: 13, color: premium.deepCharcoal)))])))],
            const SizedBox(height: 12),
            SizedBox(width: double.infinity, height: 48, child: ElevatedButton(
              onPressed: () => _subscribe(p['id']),
              style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
              child: Text(p['price'] > 0 ? 'Subscribe' : 'Join Free', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)))),
          ]))));
      });
  }
}
