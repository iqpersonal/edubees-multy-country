import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/glassmorphism_container.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';

class PaymentScreen extends StatefulWidget {
  final String bookingId;
  const PaymentScreen({super.key, required this.bookingId});
  @override
  State<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends State<PaymentScreen> {
  Map<String, dynamic>? _booking;
  Map<String, dynamic>? _tutor;
  bool _isLoading = true;
  bool _isProcessing = false;

  @override
  void initState() {
    super.initState();
    _loadBooking();
  }

  Future<void> _loadBooking() async {
    try {
      final bookingDoc = await FirebaseFirestore.instance.collection('bookings').doc(widget.bookingId).get();
      if (!bookingDoc.exists) { if (mounted) setState(() => _isLoading = false); return; }
      final data = bookingDoc.data()!;
      data['id'] = bookingDoc.id;
      final tutorDoc = await FirebaseFirestore.instance.collection('users').doc(data['tutorId']).get();
      if (mounted) {
        setState(() { _booking = data; _tutor = tutorDoc.exists ? tutorDoc.data() : null; _isLoading = false; });
      }
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _processPayment() async {
    setState(() => _isProcessing = true);
    try {
      await FirebaseFirestore.instance.collection('bookings').doc(widget.bookingId).update({
        'status': 'awaiting_confirmation', 'paymentStatus': 'paid', 'paidAt': FieldValue.serverTimestamp(),
      });
      if (mounted) {
        showDialog(
          context: context,
          barrierDismissible: false,
          builder: (ctx) {
            final p = Theme.of(ctx).extension<EduBeesPremiumTheme>()!;
            return AlertDialog(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(p.cardRadius)),
              content: Column(mainAxisSize: MainAxisSize.min, children: [
                Container(
                  width: 64, height: 64,
                  decoration: BoxDecoration(color: AppColors.success.withValues(alpha: 0.1), shape: BoxShape.circle),
                  child: const Icon(Icons.check_rounded, color: AppColors.success, size: 36),
                ).animate().scale(begin: const Offset(0, 0), end: const Offset(1, 1), duration: 500.ms, curve: Curves.easeOutBack),
                const SizedBox(height: 20),
                Text('Payment Successful!', style: GoogleFonts.plusJakartaSans(fontSize: 20, fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                Text('Your session has been booked', style: GoogleFonts.inter(color: AppColors.textSecondary)),
                const SizedBox(height: 24),
                SizedBox(width: double.infinity, child: ElevatedButton(
                  onPressed: () { Navigator.pop(ctx); context.go('/home'); },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: p.honeyGold, foregroundColor: p.deepCharcoal, elevation: 0,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(p.tileRadius)),
                  ),
                  child: Text('Go to Dashboard', style: GoogleFonts.inter(fontWeight: FontWeight.w600)),
                )),
              ]),
            );
          },
        );
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Payment failed: $e')));
    } finally {
      if (mounted) setState(() => _isProcessing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    if (_isLoading) return Scaffold(backgroundColor: premium.softIvory, body: Center(child: CircularProgressIndicator(color: premium.deepTeal)));
    if (_booking == null) return Scaffold(backgroundColor: premium.softIvory, appBar: AppBar(backgroundColor: Colors.transparent, elevation: 0), body: Center(child: Text('Booking not found', style: GoogleFonts.inter())));

    final tutorName = _booking!['tutorName'] ?? 'Unknown';
    final subject = _booking!['subject'] ?? '';
    final slot = _booking!['slot'] ?? '';
    final price = (_booking!['price'] ?? 0).toDouble();
    final platformFee = price * 0.1;
    final total = price + platformFee;

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(child: _buildHeader(premium)),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 20, 24, 0),
              child: Column(children: [
                PremiumCard(
                  animationIndex: 0,
                  padding: const EdgeInsets.all(20),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('Session Details', style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                    const SizedBox(height: 16),
                    _infoRow(premium, 'Tutor', tutorName),
                    if (subject.isNotEmpty) _infoRow(premium, 'Subject', subject),
                    if (slot.isNotEmpty) _infoRow(premium, 'Time', slot),
                  ]),
                ),
                const SizedBox(height: 16),
                PremiumCard(
                  animationIndex: 1,
                  padding: const EdgeInsets.all(20),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('Price Breakdown', style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                    const SizedBox(height: 16),
                    _priceRow(premium, 'Session Fee', '${price.toStringAsFixed(0)} INR', false),
                    _priceRow(premium, 'Platform Fee (10%)', '${platformFee.toStringAsFixed(0)} INR', false),
                    Divider(color: AppColors.border.withValues(alpha: 0.5), height: 24),
                    _priceRow(premium, 'Total', '${total.toStringAsFixed(0)} INR', true),
                  ]),
                ),
                const SizedBox(height: 100),
              ]),
            ),
          ),
        ],
      ),
      bottomNavigationBar: Container(
        padding: EdgeInsets.only(left: 24, right: 24, bottom: MediaQuery.of(context).padding.bottom + 12, top: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 20, offset: const Offset(0, -4))],
        ),
        child: Row(children: [
          Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${total.toStringAsFixed(0)} INR', style: GoogleFonts.plusJakartaSans(fontSize: 22, fontWeight: FontWeight.w700, color: premium.deepTeal)),
            Text('Total', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
          ]),
          const SizedBox(width: 20),
          Expanded(child: ElevatedButton(
            onPressed: _isProcessing ? null : _processPayment,
            style: ElevatedButton.styleFrom(
              backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal, elevation: 0,
              padding: const EdgeInsets.symmetric(vertical: 16),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
            ),
            child: _isProcessing
                ? SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: premium.deepCharcoal, strokeWidth: 2))
                : Text('Pay Now', style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w600)),
          )),
        ]),
      ),
    );
  }

  Widget _buildHeader(EduBeesPremiumTheme premium) {
    final topPadding = MediaQuery.of(context).padding.top;
    return Container(
      width: double.infinity,
      padding: EdgeInsets.only(top: topPadding + 12, left: 24, right: 24, bottom: 28),
      decoration: BoxDecoration(gradient: premium.headerGradient),
      child: CustomPaint(
        painter: HoneycombPainter(color: premium.honeyGold, hexSize: 30, opacity: 0.05),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          GestureDetector(
            onTap: () => Navigator.pop(context),
            child: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 26),
          ),
          const SizedBox(height: 20),
          Text('Payment', style: GoogleFonts.plusJakartaSans(fontSize: 28, fontWeight: FontWeight.w700, color: Colors.white, letterSpacing: -0.01)),
          const SizedBox(height: 4),
          Text('Complete your booking', style: GoogleFonts.inter(fontSize: 15, color: Colors.white.withValues(alpha: 0.7))),
        ]),
      ),
    ).animate().fadeIn(duration: 400.ms);
  }

  Widget _infoRow(EduBeesPremiumTheme premium, String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: GoogleFonts.inter(fontSize: 14, color: AppColors.textSecondary)),
        Text(value, style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
      ]),
    );
  }

  Widget _priceRow(EduBeesPremiumTheme premium, String label, String value, bool isTotal) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text(label, style: GoogleFonts.inter(fontSize: isTotal ? 16 : 14, fontWeight: isTotal ? FontWeight.w600 : FontWeight.w400, color: isTotal ? premium.deepCharcoal : AppColors.textSecondary)),
        Text(value, style: GoogleFonts.plusJakartaSans(fontSize: isTotal ? 18 : 14, fontWeight: isTotal ? FontWeight.w700 : FontWeight.w500, color: isTotal ? premium.deepTeal : premium.deepCharcoal)),
      ]),
    );
  }
}
