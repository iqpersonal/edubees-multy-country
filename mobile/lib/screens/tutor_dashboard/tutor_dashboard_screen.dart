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

class TutorDashboardScreen extends StatefulWidget {
  const TutorDashboardScreen({super.key});
  @override
  State<TutorDashboardScreen> createState() => _TutorDashboardScreenState();
}

class _TutorDashboardScreenState extends State<TutorDashboardScreen> {
  List<Map<String, dynamic>> _bookings = [];
  Map<String, dynamic>? _profile;
  bool _isLoading = true;

  final List<String> _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  final List<String> _times = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];
  final Set<String> _selectedSlots = {};

  @override
  void initState() { super.initState(); _loadData(); }

  Future<void> _loadData() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;
    try {
      final profileDoc = await FirebaseFirestore.instance.collection('users').doc(user.uid).get();
      final bookingsSnap = await FirebaseFirestore.instance.collection('bookings')
          .where('tutorId', isEqualTo: user.uid).where('status', isEqualTo: 'confirmed').get();
      final availSnap = await FirebaseFirestore.instance.collection('users').doc(user.uid).collection('availability').get();
      setState(() {
        _profile = profileDoc.data();
        _bookings = bookingsSnap.docs.map((d) { final data = d.data(); data['id'] = d.id; return data; }).toList();
        for (final doc in availSnap.docs) {
          final data = doc.data();
          if (data['slot'] != null) {
            _selectedSlots.add(data['slot'] as String);
          } else if (data['startTime'] != null) {
            final dt = DateTime.tryParse(data['startTime'] as String);
            if (dt != null) {
              const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
              final day = dayNames[dt.weekday - 1];
              final time = '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
              _selectedSlots.add('$day $time');
            }
          }
        }
        _isLoading = false;
      });
    } catch (e) { setState(() => _isLoading = false); }
  }

  Future<void> _saveAvailability() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;
    final availRef = FirebaseFirestore.instance.collection('users').doc(user.uid).collection('availability');
    final existing = await availRef.get();
    var deleteBatch = FirebaseFirestore.instance.batch();
    int deleteCount = 0;
    for (final doc in existing.docs) {
      if (doc.data()['isBooked'] != true) {
        deleteBatch.delete(doc.reference);
        deleteCount++;
        if (deleteCount >= 499) { await deleteBatch.commit(); deleteBatch = FirebaseFirestore.instance.batch(); deleteCount = 0; }
      }
    }
    if (deleteCount > 0) await deleteBatch.commit();
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    var writeBatch = FirebaseFirestore.instance.batch();
    int writeCount = 0;
    for (int i = 0; i < 28; i++) {
      final date = today.add(Duration(days: i));
      const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      final dayName = dayNames[date.weekday - 1];
      for (final slot in _selectedSlots) {
        if (!slot.startsWith(dayName)) continue;
        final timePart = slot.split(' ').last;
        final parts = timePart.split(':');
        final hour = int.tryParse(parts[0]) ?? 0;
        final minute = int.tryParse(parts[1]) ?? 0;
        final slotStart = DateTime(date.year, date.month, date.day, hour, minute);
        if (slotStart.isBefore(now)) continue;
        final slotEnd = slotStart.add(const Duration(hours: 1));
        final slotId = '${slotStart.toIso8601String()}_${user.uid}';
        writeBatch.set(availRef.doc(slotId), {
          'startTime': slotStart.toIso8601String(), 'endTime': slotEnd.toIso8601String(),
          'isBooked': false, 'bookedBy': null, 'bookingId': null, 'createdAt': FieldValue.serverTimestamp(),
        });
        writeCount++;
        if (writeCount >= 499) { await writeBatch.commit(); writeBatch = FirebaseFirestore.instance.batch(); writeCount = 0; }
      }
    }
    if (writeCount > 0) await writeBatch.commit();
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Availability saved for 4 weeks'), backgroundColor: AppColors.success));
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    if (_isLoading) return Scaffold(backgroundColor: premium.softIvory, body: Center(child: CircularProgressIndicator(color: premium.deepTeal)));
    final name = _profile?['name'] ?? 'Tutor';

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: CustomScrollView(slivers: [
        SliverAppBar(expandedHeight: 180, pinned: true, backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
          flexibleSpace: FlexibleSpaceBar(
            title: Text('Welcome back,', style: GoogleFonts.plusJakartaSans(fontSize: 14, fontWeight: FontWeight.w500)),
            background: Container(
              decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [premium.deepCharcoal, premium.deepTeal])),
              child: Stack(children: [
                Positioned.fill(child: CustomPaint(painter: HoneycombPainter(color: Colors.white.withValues(alpha: 0.06), hexSize: 30))),
                Padding(padding: const EdgeInsets.fromLTRB(24, 80, 24, 50), child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.end, children: [
                  Text('Welcome back,', style: GoogleFonts.inter(fontSize: 14, color: Colors.white70)),
                  const SizedBox(height: 4),
                  Text(name.toString().split(' ').first, style: GoogleFonts.plusJakartaSans(fontSize: 26, fontWeight: FontWeight.w700, color: Colors.white)),
                ])),
              ]),
            ),
          ),
        ),
        SliverPadding(padding: const EdgeInsets.all(24), sliver: SliverList(delegate: SliverChildListDelegate([
          Row(children: [
            Expanded(child: StatTile(icon: Icons.people, label: 'Students', value: _bookings.length.toString())),
            const SizedBox(width: 12),
            Expanded(child: StatTile(icon: Icons.calendar_today, label: 'Sessions', value: _bookings.length.toString())),
          ]).animate().fadeIn(duration: 400.ms).slideY(begin: 0.1, end: 0),
          const SizedBox(height: 24),
          Text('Upcoming Sessions', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 12),
          if (_bookings.isEmpty)
            PremiumCard(child: Padding(padding: const EdgeInsets.all(32), child: Column(children: [
              Icon(Icons.calendar_today, size: 48, color: premium.deepTeal.withValues(alpha: 0.3)),
              const SizedBox(height: 12),
              Text('No upcoming sessions', style: GoogleFonts.inter(color: AppColors.textSecondary)),
            ])))
          else
            ..._bookings.map((b) => Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: PremiumCard(child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [
                Container(width: 48, height: 48,
                  decoration: BoxDecoration(color: premium.deepTeal.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
                  child: Icon(Icons.video_call, color: premium.deepTeal)),
                const SizedBox(width: 12),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(b['studentName'] ?? 'Student', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                  Text(b['slot'] ?? '', style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 12)),
                ])),
                SizedBox(height: 36, child: ElevatedButton(
                  onPressed: () => context.push('/classroom/${b['id']}'),
                  style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)), padding: const EdgeInsets.symmetric(horizontal: 16)),
                  child: Text('Join', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 12)),
                )),
              ]))),
            )),
          const SizedBox(height: 24),
          Text('Set Availability', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 12),
          PremiumCard(child: Padding(padding: const EdgeInsets.all(16), child: Column(children: [
            SingleChildScrollView(scrollDirection: Axis.horizontal, child: DataTable(
              headingTextStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, fontSize: 12, color: premium.deepCharcoal),
              dataTextStyle: GoogleFonts.inter(fontSize: 12),
              columns: [const DataColumn(label: Text('Time')), ..._days.map((d) => DataColumn(label: Text(d)))],
              rows: _times.map((time) => DataRow(cells: [
                DataCell(Text(time)),
                ..._days.map((day) {
                  final slot = '$day $time';
                  final selected = _selectedSlots.contains(slot);
                  return DataCell(GestureDetector(
                    onTap: () => setState(() { if (selected) _selectedSlots.remove(slot); else _selectedSlots.add(slot); }),
                    child: AnimatedContainer(duration: const Duration(milliseconds: 200), width: 40, height: 30,
                      decoration: BoxDecoration(color: selected ? premium.deepTeal : premium.deepTeal.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(6)),
                      child: selected ? const Icon(Icons.check, size: 16, color: Colors.white) : null),
                  ));
                }),
              ])).toList(),
            )),
            const SizedBox(height: 16),
            SizedBox(width: double.infinity, height: 48, child: ElevatedButton(
              onPressed: _saveAvailability,
              style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
              child: Text('Save Availability', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 15)),
            )),
          ]))),
        ]))),
      ]),
    );
  }
}
