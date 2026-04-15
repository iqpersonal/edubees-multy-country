import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class BookingsManagementScreen extends StatefulWidget {
  const BookingsManagementScreen({super.key});
  @override
  State<BookingsManagementScreen> createState() => _BookingsManagementScreenState();
}

class _BookingsManagementScreenState extends State<BookingsManagementScreen> {
  final _db = FirebaseFirestore.instance;
  bool _loading = true;
  List<Map<String, dynamic>> _bookings = [];
  String _statusFilter = 'all';
  final _searchController = TextEditingController();

  @override
  void initState() { super.initState(); _loadBookings(); }

  @override
  void dispose() { _searchController.dispose(); super.dispose(); }

  Future<void> _loadBookings() async {
    setState(() => _loading = true);
    try {
      final snap = await _db.collection('bookings').get();
      _bookings = snap.docs.map((d) => {'id': d.id, ...d.data()}).toList();
    } catch (e) { debugPrint('Error loading bookings: $e'); }
    setState(() => _loading = false);
  }

  List<Map<String, dynamic>> get _filteredBookings {
    final query = _searchController.text.toLowerCase();
    return _bookings.where((b) {
      final studentName = (b['studentName'] ?? '').toString().toLowerCase();
      final teacherName = (b['teacherName'] ?? '').toString().toLowerCase();
      final subject = (b['subject'] ?? '').toString().toLowerCase();
      final status = b['status'] ?? 'pending';
      final matchesSearch = query.isEmpty || studentName.contains(query) || teacherName.contains(query) || subject.contains(query);
      final matchesStatus = _statusFilter == 'all' || status == _statusFilter;
      return matchesSearch && matchesStatus;
    }).toList();
  }

  Future<void> _updateBookingStatus(String bookingId, String newStatus) async {
    await _db.collection('bookings').doc(bookingId).update({
      'status': newStatus, 'updatedAt': FieldValue.serverTimestamp(),
    });
    await _loadBookings();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Booking updated to $newStatus')));
    }
  }

  double get _totalRevenue {
    return _bookings.where((b) => b['paymentStatus'] == 'paid')
        .fold(0.0, (total, b) => total + ((b['amount'] ?? 0) as num).toDouble());
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final pending = _bookings.where((b) => b['status'] == 'pending').length;
    final confirmed = _bookings.where((b) => b['status'] == 'confirmed').length;
    final completed = _bookings.where((b) => b['status'] == 'completed').length;
    final filtered = _filteredBookings;

    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Bookings', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal,
        automaticallyImplyLeading: false,
        actions: [IconButton(icon: Icon(Icons.refresh, color: premium.deepTeal), onPressed: _loadBookings)],
      ),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : Column(children: [
              Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Row(children: [
                _buildMiniStat('Total', _bookings.length, premium.deepTeal, premium),
                const SizedBox(width: 6),
                _buildMiniStat('Pending', pending, Colors.orange, premium),
                const SizedBox(width: 6),
                _buildMiniStat('Confirmed', confirmed, Colors.green, premium),
                const SizedBox(width: 6),
                _buildMiniStat('Done', completed, premium.honeyGold, premium),
              ])),
              const SizedBox(height: 8),
              Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: Colors.green.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
                child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  const Icon(Icons.monetization_on, color: Colors.green, size: 20), const SizedBox(width: 8),
                  Text('Revenue: ${NumberFormat.currency(symbol: '\u20B9', decimalDigits: 0).format(_totalRevenue)}',
                      style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: Colors.green)),
                ]))),
              const SizedBox(height: 12),
              Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: TextField(
                controller: _searchController, style: GoogleFonts.inter(color: premium.deepCharcoal),
                decoration: InputDecoration(hintText: 'Search bookings...', hintStyle: GoogleFonts.inter(),
                  prefixIcon: Icon(Icons.search, color: premium.deepTeal),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16)),
                onChanged: (_) => setState(() {}))),
              const SizedBox(height: 8),
              SizedBox(height: 36, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 16),
                children: ['all', 'pending', 'confirmed', 'completed', 'cancelled', 'no-show'].map((s) {
                  return Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(
                    label: Text(s == 'all' ? 'All' : s[0].toUpperCase() + s.substring(1), style: GoogleFonts.inter(fontSize: 12)),
                    selected: _statusFilter == s,
                    onSelected: (_) => setState(() => _statusFilter = s),
                    selectedColor: premium.deepTeal.withValues(alpha: 0.2)));
                }).toList())),
              const SizedBox(height: 8),
              Expanded(child: RefreshIndicator(onRefresh: _loadBookings, color: premium.deepTeal,
                child: filtered.isEmpty
                    ? Center(child: Text('No bookings found', style: GoogleFonts.inter(color: AppColors.textSecondary)))
                    : ListView.builder(itemCount: filtered.length, padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemBuilder: (_, i) => _buildBookingCard(filtered[i], premium)))),
            ]),
    );
  }

  Widget _buildMiniStat(String label, int count, Color color, EduBeesPremiumTheme premium) {
    return Expanded(child: Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
      child: Column(children: [
        Text('$count', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: color)),
        Text(label, style: GoogleFonts.inter(fontSize: 10, color: color)),
      ])));
  }

  Widget _buildBookingCard(Map<String, dynamic> booking, EduBeesPremiumTheme premium) {
    final studentName = booking['studentName'] ?? 'Unknown';
    final teacherName = booking['teacherName'] ?? 'Unknown';
    final subject = booking['subject'] ?? '';
    final status = booking['status'] ?? 'pending';
    final amount = booking['amount'] ?? 0;
    final paymentStatus = booking['paymentStatus'] ?? 'pending';

    Color statusColor;
    switch (status) {
      case 'confirmed': statusColor = Colors.green; break;
      case 'completed': statusColor = premium.honeyGold; break;
      case 'cancelled': statusColor = Colors.red; break;
      case 'no-show': statusColor = Colors.grey; break;
      default: statusColor = Colors.orange;
    }

    return Padding(padding: const EdgeInsets.only(bottom: 8), child: PremiumCard(child: InkWell(
      borderRadius: BorderRadius.circular(premium.cardRadius),
      onTap: () => _showBookingDetail(booking, premium),
      child: Padding(padding: const EdgeInsets.all(12), child: Row(children: [
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Student: $studentName', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
          Text('Teacher: $teacherName', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
          if (subject.isNotEmpty) Text(subject, style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
        ])),
        Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
          Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(color: statusColor.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(8)),
            child: Text(status, style: GoogleFonts.inter(fontSize: 11, color: statusColor, fontWeight: FontWeight.w600))),
          const SizedBox(height: 4),
          Text('\u20B9$amount', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          Text(paymentStatus, style: GoogleFonts.inter(fontSize: 11, color: paymentStatus == 'paid' ? Colors.green : Colors.orange)),
        ]),
      ])))));
  }

  void _showBookingDetail(Map<String, dynamic> booking, EduBeesPremiumTheme premium) {
    final id = booking['id'];
    final status = booking['status'] ?? 'pending';
    showModalBottomSheet(context: context, isScrollControlled: true,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(premium.cardRadius))),
      builder: (_) => Padding(padding: const EdgeInsets.all(24), child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Center(child: Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey[300], borderRadius: BorderRadius.circular(2)))),
        const SizedBox(height: 16),
        Text('Booking Details', style: GoogleFonts.plusJakartaSans(fontSize: 20, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
        const SizedBox(height: 16),
        _detailRow('Student', booking['studentName'] ?? 'Unknown', premium),
        _detailRow('Teacher', booking['teacherName'] ?? 'Unknown', premium),
        _detailRow('Subject', booking['subject'] ?? '-', premium),
        _detailRow('Amount', '\u20B9${booking['amount'] ?? 0}', premium),
        _detailRow('Status', status, premium),
        _detailRow('Payment', booking['paymentStatus'] ?? 'pending', premium),
        if (booking['notes'] != null) _detailRow('Notes', booking['notes'], premium),
        const SizedBox(height: 16),
        Text('Update Status:', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
        const SizedBox(height: 8),
        Wrap(spacing: 8, children: ['pending', 'confirmed', 'completed', 'cancelled', 'no-show']
            .where((s) => s != status)
            .map((s) => ActionChip(label: Text(s, style: GoogleFonts.inter(fontSize: 12)),
                  backgroundColor: premium.deepTeal.withValues(alpha: 0.1),
                  onPressed: () { Navigator.pop(context); _updateBookingStatus(id, s); })).toList()),
        const SizedBox(height: 16),
      ])));
  }

  Widget _detailRow(String label, String value, EduBeesPremiumTheme premium) {
    return Padding(padding: const EdgeInsets.only(bottom: 8), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      SizedBox(width: 100, child: Text('$label:', style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13))),
      Expanded(child: Text(value, style: GoogleFonts.inter(fontWeight: FontWeight.w500, color: premium.deepCharcoal))),
    ]));
  }
}
