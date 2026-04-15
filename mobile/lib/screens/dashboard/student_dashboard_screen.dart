import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/providers/home_tab_provider.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';
import '../../widgets/common/stat_tile.dart';

class StudentDashboardScreen extends ConsumerStatefulWidget {
  const StudentDashboardScreen({super.key});

  @override
  ConsumerState<StudentDashboardScreen> createState() => _StudentDashboardScreenState();
}

class _StudentDashboardScreenState extends ConsumerState<StudentDashboardScreen> {
  List<Map<String, dynamic>> _bookings = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadBookings();
  }

  Future<void> _loadBookings() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;
    try {
      final snapshot = await FirebaseFirestore.instance
          .collection('bookings')
          .where('studentId', isEqualTo: user.uid)
          .orderBy('createdAt', descending: true)
          .get();
      setState(() {
        _bookings = snapshot.docs.map((doc) {
          final data = doc.data();
          data['id'] = doc.id;
          return data;
        }).toList();
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final user = FirebaseAuth.instance.currentUser;
    final firstName = (user?.displayName ?? 'Student').split(' ').first;
    final confirmed = _bookings.where((b) => b['status'] == 'confirmed').length;
    final pending = _bookings.where((b) => b['status'] == 'pending_payment').length;

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: RefreshIndicator(
        color: premium.honeyGold,
        onRefresh: _loadBookings,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            SliverToBoxAdapter(child: _buildHeader(premium, firstName)),
            SliverToBoxAdapter(child: _buildStats(premium, confirmed, pending)),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 28, 24, 12),
                child: Text('My Sessions',
                    style: GoogleFonts.plusJakartaSans(
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        color: premium.deepCharcoal)),
              ),
            ),
            if (_isLoading)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.all(40),
                  child: Center(
                      child: CircularProgressIndicator(
                          color: premium.deepTeal)),
                ),
              )
            else if (_bookings.isEmpty)
              SliverToBoxAdapter(child: _buildEmptyState(premium))
            else
              SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, index) => Padding(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 24, vertical: 6),
                    child: _BookingCard(
                      booking: _bookings[index],
                      index: index,
                      onJoin: () =>
                          context.push('/classroom/${_bookings[index]['id']}'),
                      onPay: () =>
                          context.push('/payment/${_bookings[index]['id']}'),
                      onCancel: () =>
                          _cancelBooking(_bookings[index]['id']),
                    ),
                  ),
                  childCount: _bookings.length,
                ),
              ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 28, 24, 12),
                child: Text('Quick Actions',
                    style: GoogleFonts.plusJakartaSans(
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        color: premium.deepCharcoal)),
              ),
            ),
            SliverToBoxAdapter(child: _buildQuickActions(premium)),
            const SliverToBoxAdapter(child: SizedBox(height: 100)),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(EduBeesPremiumTheme premium, String firstName) {
    final topPadding = MediaQuery.of(context).padding.top;
    return Container(
      width: double.infinity,
      padding: EdgeInsets.only(
          top: topPadding + 20, left: 24, right: 24, bottom: 28),
      decoration: BoxDecoration(gradient: premium.headerGradient),
      child: CustomPaint(
        painter: HoneycombPainter(
            color: premium.honeyGold, hexSize: 30, opacity: 0.05),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Welcome back,',
                          style: GoogleFonts.inter(
                              fontSize: 14,
                              color:
                                  Colors.white.withValues(alpha: 0.7))),
                      const SizedBox(height: 4),
                      Text(firstName,
                          style: GoogleFonts.plusJakartaSans(
                              fontSize: 28,
                              fontWeight: FontWeight.w700,
                              color: Colors.white,
                              letterSpacing: -0.01)),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.notifications_outlined,
                      color: Colors.white, size: 26),
                  onPressed: () => context.push('/notifications'),
                ),
                IconButton(
                  icon: const Icon(Icons.settings_outlined,
                      color: Colors.white, size: 26),
                  onPressed: () => context.push('/settings'),
                ),
              ],
            ),
          ],
        ),
      ),
    ).animate().fadeIn(duration: 400.ms);
  }

  Widget _buildStats(
      EduBeesPremiumTheme premium, int confirmed, int pending) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 20, 24, 0),
      child: Row(
        children: [
          Expanded(
            child: StatTile(
              animationIndex: 0,
              icon: Icons.event_available_rounded,
              value: '$confirmed',
              label: 'Confirmed',
              emoji: null,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: StatTile(
              animationIndex: 1,
              icon: Icons.hourglass_top_rounded,
              value: '$pending',
              label: 'Pending',
              emoji: null,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: StatTile(
              animationIndex: 2,
              icon: Icons.local_fire_department_rounded,
              value: '${_bookings.length}',
              label: 'Total',
              emoji: null,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState(EduBeesPremiumTheme premium) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: PremiumCard(
        animationIndex: 0,
        padding: const EdgeInsets.all(32),
        child: Column(
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: premium.deepTeal.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Icon(Icons.calendar_today_outlined,
                  size: 30, color: premium.deepTeal),
            ),
            const SizedBox(height: 16),
            Text('No bookings yet',
                style: GoogleFonts.plusJakartaSans(
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: premium.deepCharcoal)),
            const SizedBox(height: 8),
            Text('Book a session with a tutor to get started',
                style: GoogleFonts.inter(
                    fontSize: 14, color: AppColors.textSecondary),
                textAlign: TextAlign.center),
            const SizedBox(height: 20),
            GestureDetector(
              onTap: () =>
                  ref.read(homeTabIndexProvider.notifier).state = 1,
              child: Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 24, vertical: 12),
                decoration: BoxDecoration(
                  color: premium.honeyGold,
                  borderRadius:
                      BorderRadius.circular(premium.tileRadius),
                ),
                child: Text('Find a Tutor',
                    style: GoogleFonts.inter(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: premium.deepCharcoal)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildQuickActions(EduBeesPremiumTheme premium) {
    final actions = [
      (Icons.search_rounded, 'Browse Tutors', 'Find your perfect tutor',
          () => ref.read(homeTabIndexProvider.notifier).state = 1),
      (Icons.menu_book_rounded, 'Browse Courses',
          'Explore self-paced courses',
          () => ref.read(homeTabIndexProvider.notifier).state = 2),
      (Icons.smart_toy_rounded, 'AI Homework Helper',
          'Get instant help', () => context.push('/ai-helper')),
      (Icons.quiz_rounded, 'AI Quiz Generator', 'Test your knowledge',
          () => context.push('/quiz')),
    ];
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Column(
        children: actions.asMap().entries.map((e) {
          final a = e.value;
          return Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: PremiumCard(
              animationIndex: e.key,
              onTap: a.$4,
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: premium.deepTeal.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child:
                        Icon(a.$1, color: premium.deepTeal, size: 22),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(a.$2,
                            style: GoogleFonts.plusJakartaSans(
                                fontSize: 15,
                                fontWeight: FontWeight.w600,
                                color: premium.deepCharcoal)),
                        const SizedBox(height: 2),
                        Text(a.$3,
                            style: GoogleFonts.inter(
                                fontSize: 13,
                                color: AppColors.textSecondary)),
                      ],
                    ),
                  ),
                  Icon(Icons.chevron_right_rounded,
                      color: AppColors.textSecondary.withValues(alpha: 0.5)),
                ],
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  Future<void> _cancelBooking(String bookingId) async {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(premium.cardRadius)),
        title: Text('Cancel Booking',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600)),
        content: Text('Are you sure you want to cancel this session?',
            style: GoogleFonts.inter()),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text('No',
                  style: GoogleFonts.inter(color: AppColors.textSecondary))),
          TextButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text('Yes, Cancel',
                  style: GoogleFonts.inter(color: AppColors.error))),
        ],
      ),
    );
    if (confirmed == true) {
      await FirebaseFirestore.instance
          .collection('bookings')
          .doc(bookingId)
          .update({'status': 'cancelled'});
      _loadBookings();
    }
  }
}

class _BookingCard extends StatelessWidget {
  final Map<String, dynamic> booking;
  final int index;
  final VoidCallback onJoin;
  final VoidCallback onPay;
  final VoidCallback onCancel;

  const _BookingCard(
      {required this.booking,
      required this.index,
      required this.onJoin,
      required this.onPay,
      required this.onCancel});

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final tutorName = booking['tutorName'] ?? 'Unknown';
    final subject = booking['subject'] ?? '';
    final slot = booking['slot'] ?? '';
    final status = booking['status'] ?? 'pending';
    final price = booking['price'] ?? 0;

    Color statusColor;
    String statusLabel;
    switch (status) {
      case 'confirmed':
        statusColor = AppColors.success;
        statusLabel = 'CONFIRMED';
        break;
      case 'pending_payment':
        statusColor = AppColors.warning;
        statusLabel = 'PENDING PAYMENT';
        break;
      case 'cancelled':
        statusColor = AppColors.error;
        statusLabel = 'CANCELLED';
        break;
      default:
        statusColor = Colors.grey;
        statusLabel = status.toString().toUpperCase();
    }

    return PremiumCard(
      animationIndex: index,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 22,
                backgroundColor: premium.deepTeal.withValues(alpha: 0.1),
                child: Text(
                    tutorName.isNotEmpty
                        ? tutorName[0].toUpperCase()
                        : '?',
                    style: GoogleFonts.plusJakartaSans(
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                        color: premium.deepTeal)),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(tutorName,
                        style: GoogleFonts.plusJakartaSans(
                            fontWeight: FontWeight.w600,
                            fontSize: 15,
                            color: premium.deepCharcoal)),
                    if (subject.isNotEmpty)
                      Text(subject,
                          style: GoogleFonts.inter(
                              fontSize: 13,
                              color: AppColors.textSecondary)),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.1),
                  borderRadius:
                      BorderRadius.circular(premium.tileRadius),
                ),
                child: Text(statusLabel,
                    style: GoogleFonts.inter(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: statusColor,
                        letterSpacing: 0.5)),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Icon(Icons.schedule_rounded,
                  size: 16, color: AppColors.textSecondary),
              const SizedBox(width: 6),
              Text(slot,
                  style: GoogleFonts.inter(
                      fontSize: 13,
                      color: AppColors.textSecondary)),
              const Spacer(),
              Text('$price INR',
                  style: GoogleFonts.plusJakartaSans(
                      fontWeight: FontWeight.w600,
                      color: premium.deepTeal)),
            ],
          ),
          if (status != 'cancelled') ...[
            const SizedBox(height: 14),
            Row(
              children: [
                if (status == 'pending_payment')
                  Expanded(
                    child: ElevatedButton(
                      onPressed: onPay,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: premium.honeyGold,
                        foregroundColor: premium.deepCharcoal,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(
                                premium.tileRadius)),
                      ),
                      child: Text('Pay Now',
                          style: GoogleFonts.inter(
                              fontWeight: FontWeight.w600)),
                    ),
                  ),
                if (status == 'confirmed')
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: onJoin,
                      icon: const Icon(Icons.video_call_rounded,
                          size: 18),
                      label: Text('Join Class',
                          style: GoogleFonts.inter(
                              fontWeight: FontWeight.w600)),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: premium.deepTeal,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(
                                premium.tileRadius)),
                      ),
                    ),
                  ),
                const SizedBox(width: 8),
                TextButton(
                  onPressed: onCancel,
                  child: Text('Cancel',
                      style: GoogleFonts.inter(
                          color: AppColors.error,
                          fontWeight: FontWeight.w500)),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
