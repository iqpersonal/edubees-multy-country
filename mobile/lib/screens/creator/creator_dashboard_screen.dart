import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';
import '../../widgets/common/stat_tile.dart';

class CreatorDashboardScreen extends StatefulWidget {
  const CreatorDashboardScreen({super.key});
  @override
  State<CreatorDashboardScreen> createState() => _CreatorDashboardScreenState();
}

class _CreatorDashboardScreenState extends State<CreatorDashboardScreen> {
  bool _isLoading = true;
  Map<String, dynamic>? _profile;
  int _totalMembers = 0;
  double _totalRevenue = 0;
  int _totalCourses = 0;
  double _avgRating = 0;
  int _pendingBookings = 0;
  List<Map<String, dynamic>> _recentBookings = [];

  @override
  void initState() { super.initState(); _loadDashboard(); }

  Future<void> _loadDashboard() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;
    try {
      final profileDoc = await FirebaseFirestore.instance.collection('users').doc(user.uid).get();
      _profile = profileDoc.data();
      final bookingsSnap = await FirebaseFirestore.instance.collection('bookings').where('tutorId', isEqualTo: user.uid).get();
      final allBookings = bookingsSnap.docs.map((d) { final data = d.data(); data['id'] = d.id; return data; }).toList();
      final coursesSnap = await FirebaseFirestore.instance.collection('courses').where('tutorId', isEqualTo: user.uid).get();
      final reviewsSnap = await FirebaseFirestore.instance.collection('reviews').where('teacherId', isEqualTo: user.uid).get();
      final reviews = reviewsSnap.docs.map((d) => d.data()).toList();
      final uniqueStudents = allBookings.map((b) => b['studentId']).toSet().length;
      final completed = allBookings.where((b) => b['status'] == 'completed').toList();
      final totalEarnings = completed.fold<double>(0, (s, b) => s + ((b['price'] as num?)?.toDouble() ?? 0));
      final pending = allBookings.where((b) => b['status'] == 'awaiting_confirmation').length;
      final avg = reviews.isNotEmpty ? reviews.fold<double>(0, (s, r) => s + ((r['rating'] as num?)?.toDouble() ?? 0)) / reviews.length : 0.0;
      allBookings.sort((a, b) => (b['createdAt'] ?? '').compareTo(a['createdAt'] ?? ''));
      setState(() {
        _totalMembers = uniqueStudents; _totalRevenue = totalEarnings; _totalCourses = coursesSnap.size;
        _avgRating = (avg * 10).roundToDouble() / 10;
        _pendingBookings = pending; _recentBookings = allBookings.take(5).toList(); _isLoading = false;
      });
    } catch (e) { setState(() => _isLoading = false); }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    if (_isLoading) return Scaffold(backgroundColor: premium.softIvory, body: Center(child: CircularProgressIndicator(color: premium.deepTeal)));
    final brandName = _profile?['brandName'] ?? _profile?['name'] ?? 'Creator';
    final tier = _profile?['subscriptionTier'] ?? 'free';

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: RefreshIndicator(
        onRefresh: _loadDashboard,
        child: CustomScrollView(slivers: [
          SliverAppBar(expandedHeight: 180, pinned: true, backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
            flexibleSpace: FlexibleSpaceBar(
              title: Text(brandName.toString(), style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700), maxLines: 1, overflow: TextOverflow.ellipsis),
              background: Container(
                decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [premium.deepCharcoal, premium.deepTeal])),
                child: Stack(children: [
                  Positioned.fill(child: CustomPaint(painter: HoneycombPainter(color: Colors.white.withValues(alpha: 0.06), hexSize: 30))),
                  Padding(padding: const EdgeInsets.fromLTRB(24, 80, 24, 50), child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.end, children: [
                    Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                      Text('Creator Dashboard', style: GoogleFonts.inter(fontSize: 14, color: Colors.white70)),
                      Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(color: premium.honeyGold.withValues(alpha: 0.25), borderRadius: BorderRadius.circular(12)),
                        child: Text('${tier[0].toUpperCase()}${tier.substring(1)} Plan', style: GoogleFonts.inter(color: premium.honeyGold, fontSize: 12, fontWeight: FontWeight.w600))),
                    ]),
                    if (_profile?['tagline'] != null) ...[const SizedBox(height: 4),
                      Text(_profile!['tagline'], style: GoogleFonts.inter(fontSize: 13, color: Colors.white70))],
                  ])),
                ]),
              ),
            ),
          ),
          SliverPadding(padding: const EdgeInsets.all(24), sliver: SliverList(delegate: SliverChildListDelegate([
            Row(children: [
              Expanded(child: StatTile(icon: Icons.people, label: 'Members', value: '$_totalMembers')),
              const SizedBox(width: 12),
              Expanded(child: StatTile(icon: Icons.attach_money, label: 'Revenue', value: '\$${_totalRevenue.toStringAsFixed(0)}')),
            ]).animate().fadeIn(duration: 400.ms).slideY(begin: 0.1, end: 0),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: StatTile(icon: Icons.menu_book, label: 'Courses', value: '$_totalCourses')),
              const SizedBox(width: 12),
              Expanded(child: StatTile(icon: Icons.star, label: 'Rating', value: _avgRating > 0 ? '$_avgRating' : '-')),
            ]).animate().fadeIn(duration: 400.ms, delay: 100.ms).slideY(begin: 0.1, end: 0),
            const SizedBox(height: 24),
            Text('Quick Actions', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
            const SizedBox(height: 12),
            _actionTile(premium, 'Create Course', 'Build and sell a new course', Icons.add_circle_outline, premium.deepTeal, () {}),
            _actionTile(premium, 'View Earnings', 'Check payouts & revenue', Icons.account_balance_wallet, Colors.green, () {}),
            _actionTile(premium, 'Edit Profile', 'Update your creator brand', Icons.edit, premium.honeyGold, () => context.push('/creator-onboarding')),
            const SizedBox(height: 24),
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              Text('Recent Bookings', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
              if (_pendingBookings > 0) Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(color: premium.honeyGold.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(12)),
                child: Text('$_pendingBookings pending', style: GoogleFonts.inter(color: premium.honeyGold, fontSize: 12, fontWeight: FontWeight.w600))),
            ]),
            const SizedBox(height: 12),
            if (_recentBookings.isEmpty)
              PremiumCard(child: Padding(padding: const EdgeInsets.all(24), child: Column(children: [
                Icon(Icons.menu_book_outlined, size: 48, color: premium.deepTeal.withValues(alpha: 0.3)),
                const SizedBox(height: 8),
                Text('No bookings yet', style: GoogleFonts.inter(color: AppColors.textSecondary)),
              ])))
            else
              ...(_recentBookings.map((b) => _bookingTile(premium, b))),
          ]))),
        ]),
      ),
    );
  }

  Widget _actionTile(EduBeesPremiumTheme premium, String title, String subtitle, IconData icon, Color color, VoidCallback onTap) {
    return Padding(padding: const EdgeInsets.only(bottom: 8), child: PremiumCard(
      child: InkWell(onTap: onTap, borderRadius: BorderRadius.circular(premium.cardRadius),
        child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [
          Container(width: 44, height: 44,
            decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(10)),
            child: Icon(icon, color: color)),
          const SizedBox(width: 12),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(title, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
            Text(subtitle, style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 12)),
          ])),
          Icon(Icons.chevron_right, color: AppColors.textSecondary),
        ]))),
    ));
  }

  Widget _bookingTile(EduBeesPremiumTheme premium, Map<String, dynamic> booking) {
    final status = booking['status'] as String? ?? 'unknown';
    Color statusColor;
    switch (status) {
      case 'completed': statusColor = Colors.green; break;
      case 'confirmed': statusColor = premium.deepTeal; break;
      case 'cancelled': statusColor = Colors.red; break;
      default: statusColor = premium.honeyGold; break;
    }
    return Padding(padding: const EdgeInsets.only(bottom: 8), child: PremiumCard(
      child: Padding(padding: const EdgeInsets.all(12), child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Booking #${(booking['id'] as String? ?? '').length > 8 ? (booking['id'] as String).substring(0, 8) : booking['id'] ?? ''}',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w500, fontSize: 14, color: premium.deepCharcoal)),
          Text(booking['startTime'] != null ? DateTime.tryParse(booking['startTime'])?.toString().split(' ').first ?? '' : '',
            style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 12)),
        ]),
        Row(children: [
          Text('${booking['price'] ?? 0} ${booking['currency'] ?? ''}', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w500, color: premium.deepCharcoal)),
          const SizedBox(width: 8),
          Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(color: statusColor.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
            child: Text(status, style: GoogleFonts.inter(color: statusColor, fontSize: 11, fontWeight: FontWeight.w500))),
        ]),
      ])),
    ));
  }
}
