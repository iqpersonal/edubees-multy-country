import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class PayoutsManagementScreen extends StatefulWidget {
  const PayoutsManagementScreen({super.key});
  @override
  State<PayoutsManagementScreen> createState() => _PayoutsManagementScreenState();
}

class _PayoutsManagementScreenState extends State<PayoutsManagementScreen> {
  final _db = FirebaseFirestore.instance;
  bool _loading = true;
  List<Map<String, dynamic>> _payouts = [];
  String _statusFilter = 'pending';

  @override
  void initState() { super.initState(); _loadPayouts(); }

  Future<void> _loadPayouts() async {
    setState(() => _loading = true);
    try {
      final snap = await _db.collection('tutorPayouts').get();
      _payouts = snap.docs.map((d) => {'id': d.id, ...d.data()}).toList();
    } catch (e) { debugPrint('Error loading payouts: $e'); }
    setState(() => _loading = false);
  }

  List<Map<String, dynamic>> get _filteredPayouts {
    if (_statusFilter == 'all') return _payouts;
    return _payouts.where((p) => p['status'] == _statusFilter).toList();
  }

  double _sumByStatus(String status) {
    return _payouts.where((p) => p['status'] == status)
        .fold(0.0, (acc, p) => acc + (p['amount'] as num? ?? 0).toDouble());
  }

  Future<void> _approvePayout(String id) async {
    await _db.collection('tutorPayouts').doc(id).update({
      'status': 'processing', 'approvedAt': FieldValue.serverTimestamp(),
    });
    await _loadPayouts();
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Payout approved')));
  }

  Future<void> _completePayout(String id) async {
    final trackingController = TextEditingController();
    final result = await showDialog<bool>(context: context, builder: (ctx) {
      final premium = Theme.of(ctx).extension<EduBeesPremiumTheme>()!;
      return AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.cardRadius)),
        title: Text('Complete Payout', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
        content: TextField(controller: trackingController,
          decoration: InputDecoration(labelText: 'Tracking / Reference Number', labelStyle: GoogleFonts.inter(),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(premium.tileRadius)))),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: Text('Complete', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700))),
        ]);
    });
    if (result == true) {
      await _db.collection('tutorPayouts').doc(id).update({
        'status': 'completed', 'trackingNumber': trackingController.text, 'processedAt': FieldValue.serverTimestamp(),
      });
      await _loadPayouts();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Payout completed')));
    }
    trackingController.dispose();
  }

  Future<void> _rejectPayout(String id) async {
    final reasonController = TextEditingController();
    final result = await showDialog<bool>(context: context, builder: (ctx) {
      final premium = Theme.of(ctx).extension<EduBeesPremiumTheme>()!;
      return AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.cardRadius)),
        title: Text('Reject Payout', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: Colors.red)),
        content: TextField(controller: reasonController, maxLines: 3,
          decoration: InputDecoration(labelText: 'Reason for rejection', labelStyle: GoogleFonts.inter(),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(premium.tileRadius)))),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: Text('Reject', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700))),
        ]);
    });
    if (result == true) {
      await _db.collection('tutorPayouts').doc(id).update({
        'status': 'rejected', 'rejectionReason': reasonController.text,
      });
      await _loadPayouts();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Payout rejected')));
    }
    reasonController.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final fmt = NumberFormat.currency(locale: 'en_IN', symbol: '\u20b9');
    final payouts = _filteredPayouts;

    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Payouts', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
        automaticallyImplyLeading: false,
        actions: [IconButton(icon: const Icon(Icons.refresh), onPressed: _loadPayouts)],
      ),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : Column(children: [
              Padding(padding: const EdgeInsets.all(16), child: Row(children: [
                _buildAmountCard('Pending', _sumByStatus('pending'), Colors.orange, fmt, premium),
                const SizedBox(width: 8),
                _buildAmountCard('Processing', _sumByStatus('processing'), Colors.blue, fmt, premium),
                const SizedBox(width: 8),
                _buildAmountCard('Completed', _sumByStatus('completed'), Colors.green, fmt, premium),
              ])),
              SizedBox(height: 36, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 16),
                children: ['pending', 'processing', 'completed', 'all'].map((s) {
                  return Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(
                    label: Text(s == 'all' ? 'All' : s[0].toUpperCase() + s.substring(1), style: GoogleFonts.inter(fontSize: 12)),
                    selected: _statusFilter == s,
                    onSelected: (_) => setState(() => _statusFilter = s),
                    selectedColor: premium.deepTeal.withValues(alpha: 0.2)));
                }).toList())),
              const SizedBox(height: 8),
              Expanded(child: payouts.isEmpty
                  ? Center(child: Text('No payouts found', style: GoogleFonts.inter(color: AppColors.textSecondary)))
                  : ListView.builder(itemCount: payouts.length, padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemBuilder: (_, i) => _buildPayoutCard(payouts[i], fmt, premium))),
            ]),
    );
  }

  Widget _buildAmountCard(String label, double amount, Color color, NumberFormat fmt, EduBeesPremiumTheme premium) {
    return Expanded(child: Container(padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
      child: Column(children: [
        Text(fmt.format(amount), style: GoogleFonts.plusJakartaSans(fontSize: 14, fontWeight: FontWeight.w700, color: color),
          overflow: TextOverflow.ellipsis),
        Text(label, style: GoogleFonts.inter(fontSize: 11, color: color)),
      ])));
  }

  Widget _buildPayoutCard(Map<String, dynamic> payout, NumberFormat fmt, EduBeesPremiumTheme premium) {
    final status = payout['status'] ?? 'pending';
    final name = payout['tutorName'] ?? 'Unknown';
    final email = payout['tutorEmail'] ?? '';
    final amount = (payout['amount'] as num? ?? 0).toDouble();
    final id = payout['id'] ?? '';
    final requestedAt = payout['requestedAt'];
    final iban = payout['iban']?.toString() ?? '';
    final bankName = payout['bankName'] ?? '';
    final trackingNumber = payout['trackingNumber'] ?? '';
    final rejectionReason = payout['rejectionReason'] ?? '';

    IconData statusIcon; Color statusColor;
    switch (status) {
      case 'processing': statusIcon = Icons.hourglass_top; statusColor = Colors.blue; break;
      case 'completed': statusIcon = Icons.check_circle; statusColor = Colors.green; break;
      case 'rejected': statusIcon = Icons.cancel; statusColor = Colors.red; break;
      default: statusIcon = Icons.schedule; statusColor = Colors.orange;
    }

    final maskedIban = iban.length > 4 ? '${'*' * 12}${iban.substring(iban.length - 4)}' : iban;
    String dateStr = '';
    if (requestedAt is Timestamp) { dateStr = DateFormat('dd MMM yyyy').format(requestedAt.toDate()); }

    return Padding(padding: const EdgeInsets.only(bottom: 8), child: PremiumCard(child: Padding(
      padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Icon(statusIcon, color: statusColor, size: 20),
          const SizedBox(width: 8),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(name, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
            Text(email, style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
          ])),
          Text(fmt.format(amount), style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
        ]),
        const SizedBox(height: 6),
        Row(children: [
          Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
            decoration: BoxDecoration(color: statusColor.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(premium.tileRadius)),
            child: Text(status, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: statusColor))),
          if (dateStr.isNotEmpty) ...[const SizedBox(width: 8),
            Text(dateStr, style: GoogleFonts.inter(fontSize: 11, color: AppColors.textSecondary))],
        ]),
        if (maskedIban.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4),
          child: Text('IBAN: $maskedIban', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary))),
        if (bankName.isNotEmpty) Text('Bank: $bankName', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
        if (trackingNumber.isNotEmpty) Text('Tracking: $trackingNumber', style: GoogleFonts.inter(fontSize: 12, color: premium.deepTeal)),
        if (rejectionReason.isNotEmpty)
          Text('Reason: $rejectionReason', style: GoogleFonts.inter(fontSize: 12, color: Colors.red)),
        if (status == 'pending') ...[
          const SizedBox(height: 8),
          Row(mainAxisAlignment: MainAxisAlignment.end, children: [
            TextButton(onPressed: () => _rejectPayout(id),
              child: Text('Reject', style: GoogleFonts.inter(color: Colors.red, fontWeight: FontWeight.w600))),
            const SizedBox(width: 8),
            ElevatedButton(onPressed: () => _approvePayout(id),
              style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
              child: Text('Approve', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700))),
          ])
        ] else if (status == 'processing') ...[
          const SizedBox(height: 8),
          Align(alignment: Alignment.centerRight, child: ElevatedButton(onPressed: () => _completePayout(id),
            style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: Text('Mark Complete', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)))),
        ],
      ]))));
  }
}
