import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class MembershipPlansScreen extends ConsumerStatefulWidget {
  const MembershipPlansScreen({super.key});
  @override
  ConsumerState<MembershipPlansScreen> createState() => _MembershipPlansScreenState();
}

class _MembershipPlansScreenState extends ConsumerState<MembershipPlansScreen> {
  List<Map<String, dynamic>> _plans = [];
  bool _loading = true;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    // TODO: GET /memberships/plans/mine
    await Future.delayed(const Duration(milliseconds: 500));
    setState(() { _plans = []; _loading = false; });
  }

  void _showCreateDialog() {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final nameC = TextEditingController();
    final descC = TextEditingController();
    final priceC = TextEditingController(text: '0');
    String cycle = 'monthly';

    showDialog(context: context, builder: (ctx) => StatefulBuilder(
      builder: (ctx, setDialogState) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.cardRadius)),
        title: Text('New Membership Plan', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
        content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
          TextField(controller: nameC, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Plan Name', labelStyle: GoogleFonts.inter())),
          const SizedBox(height: 8),
          TextField(controller: descC, style: GoogleFonts.inter(), maxLines: 2, decoration: InputDecoration(labelText: 'Description', labelStyle: GoogleFonts.inter())),
          const SizedBox(height: 8),
          TextField(controller: priceC, style: GoogleFonts.inter(), keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: 'Price', prefixText: 'INR ', labelStyle: GoogleFonts.inter())),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(value: cycle, style: GoogleFonts.inter(color: premium.deepCharcoal),
            decoration: InputDecoration(labelText: 'Billing Cycle', labelStyle: GoogleFonts.inter()),
            items: ['monthly', 'yearly'].map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
            onChanged: (v) => setDialogState(() => cycle = v!)),
        ])),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: Text('Cancel', style: GoogleFonts.inter(color: AppColors.textSecondary))),
          ElevatedButton(
            onPressed: () async { Navigator.pop(ctx); _load(); },
            style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: Text('Create', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700))),
        ])));
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(title: Text('Membership Plans', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : _plans.isEmpty
              ? Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Icon(Icons.card_membership, size: 56, color: premium.deepTeal.withValues(alpha: 0.3)),
                  const SizedBox(height: 16),
                  Text('No plans yet', style: GoogleFonts.inter(color: AppColors.textSecondary)),
                  const SizedBox(height: 16),
                  ElevatedButton.icon(onPressed: _showCreateDialog,
                    icon: const Icon(Icons.add), label: Text('Create Plan', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                    style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)))),
                ]))
              : RefreshIndicator(onRefresh: _load,
                  child: ListView.builder(padding: const EdgeInsets.all(16), itemCount: _plans.length,
                    itemBuilder: (ctx, i) {
                      final p = _plans[i];
                      return Padding(padding: const EdgeInsets.only(bottom: 12), child: PremiumCard(
                        child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Row(children: [
                            Expanded(child: Text(p['name'] ?? '', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepCharcoal))),
                            Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                              decoration: BoxDecoration(
                                color: p['isActive'] == true ? Colors.green.withValues(alpha: 0.1) : Colors.grey.withValues(alpha: 0.1),
                                borderRadius: BorderRadius.circular(12)),
                              child: Text(p['isActive'] == true ? 'Active' : 'Inactive',
                                  style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: p['isActive'] == true ? Colors.green : Colors.grey))),
                          ]),
                          const SizedBox(height: 4),
                          Text('${p['currency'] ?? 'INR'} ${p['price'] ?? 0} / ${p['billingCycle'] ?? 'monthly'}',
                              style: GoogleFonts.plusJakartaSans(color: premium.deepTeal, fontWeight: FontWeight.w600, fontSize: 18)),
                          const SizedBox(height: 4),
                          Text('${p['subscriberCount'] ?? 0} subscribers', style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
                        ]))));
                    })),
      floatingActionButton: _plans.isNotEmpty
          ? FloatingActionButton(onPressed: _showCreateDialog, backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
              child: const Icon(Icons.add))
          : null,
    );
  }
}
