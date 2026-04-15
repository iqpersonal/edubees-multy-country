import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';
import '../../widgets/common/stat_tile.dart';
import '../../widgets/common/honeycomb_painter.dart';

class AdminDashboardScreen extends StatefulWidget {
  const AdminDashboardScreen({super.key});
  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen> {
  final _db = FirebaseFirestore.instance;
  bool _loading = true;
  int _totalUsers = 0;
  int _teachers = 0;
  int _students = 0;
  int _totalBookings = 0;
  List<Map<String, dynamic>> _recentUsers = [];

  @override
  void initState() { super.initState(); _loadStats(); }

  Future<void> _loadStats() async {
    setState(() => _loading = true);
    try {
      final usersSnap = await _db.collection('users').get();
      final bookingsSnap = await _db.collection('bookings').get();
      int teachers = 0, students = 0;
      final recent = <Map<String, dynamic>>[];
      for (final doc in usersSnap.docs) {
        final data = doc.data();
        final role = data['role'] ?? 'student';
        if (role == 'teacher' || role == 'tutor') { teachers++; } else if (role == 'student') { students++; }
        recent.add({'id': doc.id, ...data});
      }
      recent.sort((a, b) {
        final aDate = a['createdAt'];
        final bDate = b['createdAt'];
        if (aDate is Timestamp && bDate is Timestamp) return bDate.compareTo(aDate);
        return 0;
      });
      setState(() {
        _totalUsers = usersSnap.size; _teachers = teachers; _students = students;
        _totalBookings = bookingsSnap.size; _recentUsers = recent.take(5).toList(); _loading = false;
      });
    } catch (e) { setState(() => _loading = false); }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : RefreshIndicator(onRefresh: _loadStats, color: premium.deepTeal,
              child: CustomScrollView(slivers: [
                SliverAppBar(expandedHeight: 180, pinned: true, automaticallyImplyLeading: false,
                  backgroundColor: premium.deepCharcoal,
                  actions: [IconButton(icon: const Icon(Icons.refresh, color: Colors.white), onPressed: _loadStats)],
                  flexibleSpace: FlexibleSpaceBar(
                    background: Container(
                      decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight,
                        colors: [premium.deepCharcoal, premium.deepTeal])),
                      child: Stack(children: [
                        CustomPaint(painter: HoneycombPainter(color: Colors.white.withValues(alpha: 0.04)), size: Size.infinite),
                        Positioned(left: 20, bottom: 50, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text('Admin Dashboard', style: GoogleFonts.plusJakartaSans(fontSize: 26, fontWeight: FontWeight.w700, color: Colors.white)),
                          const SizedBox(height: 4),
                          Text('Platform overview', style: GoogleFonts.inter(fontSize: 14, color: Colors.white70)),
                        ])),
                      ]),
                    ),
                  ),
                ),
                SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  // Stats grid
                  GridView.count(crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
                    mainAxisSpacing: 12, crossAxisSpacing: 12, childAspectRatio: 1.6, children: [
                      StatTile(label: 'Total Users', value: '$_totalUsers', icon: Icons.people),
                      StatTile(label: 'Teachers', value: '$_teachers', icon: Icons.school),
                      StatTile(label: 'Students', value: '$_students', icon: Icons.person),
                      StatTile(label: 'Bookings', value: '$_totalBookings', icon: Icons.calendar_today),
                    ]),
                  const SizedBox(height: 24),
                  Text('Recent Signups', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                  const SizedBox(height: 12),
                  if (_recentUsers.isEmpty)
                    Center(child: Padding(padding: const EdgeInsets.all(32),
                      child: Text('No users yet', style: GoogleFonts.inter(color: AppColors.textSecondary)))),
                  ..._recentUsers.map((user) => _buildUserTile(user, premium)),
                ]))),
              ])),
    );
  }

  Widget _buildUserTile(Map<String, dynamic> user, EduBeesPremiumTheme premium) {
    final name = user['name'] ?? 'Unknown';
    final email = user['email'] ?? '';
    final role = user['role'] ?? 'student';
    final createdAt = user['createdAt'];
    String dateStr = '';
    if (createdAt is Timestamp) dateStr = DateFormat('MMM d, yyyy').format(createdAt.toDate());

    return Padding(padding: const EdgeInsets.only(bottom: 8), child: PremiumCard(
      child: ListTile(
        leading: CircleAvatar(backgroundColor: premium.deepTeal.withValues(alpha: 0.1),
          child: Text(name.isNotEmpty ? name[0].toUpperCase() : '?',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepTeal))),
        title: Text(name, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
        subtitle: Text('$email\n$role', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
        trailing: Text(dateStr, style: GoogleFonts.inter(fontSize: 11, color: AppColors.textSecondary)),
        isThreeLine: true,
      ),
    ));
  }
}
