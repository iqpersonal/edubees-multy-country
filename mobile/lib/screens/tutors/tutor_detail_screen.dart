import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';
import '../../widgets/common/tutor_profile_header.dart';

class TutorDetailScreen extends StatefulWidget {
  final String tutorId;
  const TutorDetailScreen({super.key, required this.tutorId});

  @override
  State<TutorDetailScreen> createState() => _TutorDetailScreenState();
}

class _TutorDetailScreenState extends State<TutorDetailScreen> {
  Map<String, dynamic>? _tutor;
  bool _isLoading = true;
  bool _isBooking = false;
  String? _selectedSubject;
  String? _selectedSlot;
  List<Map<String, dynamic>> _availableSlots = [];

  @override
  void initState() {
    super.initState();
    _loadTutor();
  }

  Future<void> _loadTutor() async {
    try {
      final doc = await FirebaseFirestore.instance
          .collection('users').doc(widget.tutorId).get();
      if (doc.exists) {
        setState(() {
          _tutor = doc.data()!;
          _tutor!['id'] = doc.id;
          final subjects = (_tutor!['subjects'] as List?)?.cast<String>() ?? [];
          if (subjects.isNotEmpty) _selectedSubject = subjects.first;
        });
      }
      await _loadAvailability();
    } catch (e) {
      // Handle error
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _loadAvailability() async {
    try {
      final snapshot = await FirebaseFirestore.instance
          .collection('users').doc(widget.tutorId)
          .collection('availability')
          .where('isBooked', isEqualTo: false).get();
      final List<Map<String, dynamic>> slots = [];
      for (final doc in snapshot.docs) {
        final data = doc.data();
        if (data['startTime'] != null) {
          final startStr = data['startTime'] as String;
          final startTime = DateTime.tryParse(startStr);
          if (startTime != null && startTime.isAfter(DateTime.now())) {
            slots.add({'id': doc.id, 'label': _formatDateTime(startTime), 'startTime': startStr, 'raw': data});
          }
        } else if (data['slot'] != null) {
          final slotStr = data['slot'] as String;
          final nextDate = _getNextDateForSlot(slotStr);
          if (nextDate != null) {
            slots.add({'id': doc.id, 'label': _formatSlotLabel(slotStr, nextDate), 'startTime': nextDate.toIso8601String(), 'slot': slotStr, 'raw': data});
          }
        }
      }
      slots.sort((a, b) => a['startTime'].compareTo(b['startTime']));
      if (mounted) setState(() => _availableSlots = slots);
    } catch (e) {}
  }

  String _formatDateTime(DateTime dt) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final tomorrow = today.add(const Duration(days: 1));
    final slotDate = DateTime(dt.year, dt.month, dt.day);
    String dayPart;
    if (slotDate == today) { dayPart = 'Today'; }
    else if (slotDate == tomorrow) { dayPart = 'Tomorrow'; }
    else { dayPart = DateFormat('EEE, MMM d').format(dt); }
    return '$dayPart ${DateFormat('h:mm a').format(dt)}';
  }

  DateTime? _getNextDateForSlot(String slotStr) {
    final parts = slotStr.split(' ');
    if (parts.length != 2) return null;
    final timeParts = parts[1].split(':');
    if (timeParts.length != 2) return null;
    final hour = int.tryParse(timeParts[0]);
    final minute = int.tryParse(timeParts[1]);
    if (hour == null || minute == null) return null;
    const dayMap = {'Mon': 1, 'Tue': 2, 'Wed': 3, 'Thu': 4, 'Fri': 5, 'Sat': 6, 'Sun': 7};
    final targetDay = dayMap[parts[0]];
    if (targetDay == null) return null;
    final now = DateTime.now();
    var date = DateTime(now.year, now.month, now.day, hour, minute);
    while (date.weekday != targetDay || date.isBefore(now)) { date = date.add(const Duration(days: 1)); }
    return date;
  }

  String _formatSlotLabel(String slotStr, DateTime nextDate) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final tomorrow = today.add(const Duration(days: 1));
    final slotDate = DateTime(nextDate.year, nextDate.month, nextDate.day);
    String dayPart;
    if (slotDate == today) { dayPart = 'Today'; }
    else if (slotDate == tomorrow) { dayPart = 'Tomorrow'; }
    else { dayPart = DateFormat('EEE, MMM d').format(nextDate); }
    return '$dayPart ${DateFormat('h:mm a').format(nextDate)}';
  }

  Future<void> _bookLesson() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) { context.push('/login'); return; }
    if (_selectedSlot == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please select a time slot')));
      return;
    }
    setState(() => _isBooking = true);
    try {
      final selectedSlotData = _availableSlots.firstWhere((s) => s['label'] == _selectedSlot, orElse: () => {});
      final batch = FirebaseFirestore.instance.batch();
      final bookingRef = FirebaseFirestore.instance.collection('bookings').doc();
      batch.set(bookingRef, {
        'studentId': user.uid,
        'tutorId': widget.tutorId,
        'tutorName': _tutor?['name'] ?? '',
        'studentName': user.displayName ?? '',
        'subject': _selectedSubject ?? '',
        'slot': _selectedSlot,
        'startTime': selectedSlotData['startTime'] ?? DateTime.now().add(const Duration(days: 1)).toIso8601String(),
        'status': 'pending_payment',
        'price': _tutor?['hourlyRate'] ?? 0,
        'currency': 'INR',
        'createdAt': FieldValue.serverTimestamp(),
      });
      if (selectedSlotData['id'] != null) {
        final slotRef = FirebaseFirestore.instance.collection('users').doc(widget.tutorId).collection('availability').doc(selectedSlotData['id']);
        batch.update(slotRef, {'isBooked': true, 'bookedBy': user.uid, 'bookingId': bookingRef.id});
      }
      await batch.commit();
      if (mounted) context.push('/payment/${bookingRef.id}');
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Booking failed: $e')));
    } finally {
      if (mounted) setState(() => _isBooking = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;

    if (_isLoading) {
      return Scaffold(
        backgroundColor: premium.softIvory,
        body: Center(child: CircularProgressIndicator(color: premium.deepTeal)),
      );
    }
    if (_tutor == null) {
      return Scaffold(
        backgroundColor: premium.softIvory,
        appBar: AppBar(backgroundColor: Colors.transparent, elevation: 0),
        body: Center(child: Text('Tutor not found', style: GoogleFonts.inter(color: AppColors.textSecondary))),
      );
    }

    final name = _tutor!['name'] ?? 'Unknown';
    final bio = _tutor!['bio'] ?? '';
    final rate = _tutor!['hourlyRate'] ?? 0;
    final rating = (_tutor!['rating'] ?? 0).toDouble();
    final subjects = (_tutor!['subjects'] as List?)?.cast<String>() ?? [];
    final qualifications = _tutor!['qualifications'] ?? '';
    final isVerified = _tutor!['isVerified'] == true;

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 260,
            pinned: true,
            backgroundColor: premium.deepTeal,
            foregroundColor: Colors.white,
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration: BoxDecoration(gradient: premium.headerGradient),
                child: CustomPaint(
                  painter: HoneycombPainter(color: premium.honeyGold, hexSize: 30, opacity: 0.05),
                  child: SafeArea(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const SizedBox(height: 40),
                        TutorProfileHeader(
                          name: name,
                          rating: rating,
                          reviewCount: 0,
                          badgeLabel: isVerified ? 'Verified' : 'Founding Faculty',
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _buildRateCard(premium, rate).animate().fadeIn(duration: 400.ms).slideY(begin: 0.05, end: 0),
                  if (bio.isNotEmpty) ...[
                    const SizedBox(height: 24),
                    _buildSection(premium, 'About', bio),
                  ],
                  if (subjects.isNotEmpty) ...[
                    const SizedBox(height: 24),
                    _buildSubjects(premium, subjects),
                  ],
                  if (qualifications.isNotEmpty) ...[
                    const SizedBox(height: 24),
                    _buildSection(premium, 'Qualifications', qualifications),
                  ],
                  const SizedBox(height: 28),
                  Divider(color: AppColors.border.withValues(alpha: 0.5)),
                  const SizedBox(height: 20),
                  Text('Book a Lesson',
                      style: GoogleFonts.plusJakartaSans(fontSize: 20, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                  const SizedBox(height: 16),
                  if (subjects.length > 1) ...[
                    Text('Select Subject', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8, runSpacing: 8,
                      children: subjects.map((s) {
                        final isSelected = s == _selectedSubject;
                        return ChoiceChip(
                          label: Text(s, style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w500, color: isSelected ? Colors.white : premium.deepCharcoal)),
                          selected: isSelected,
                          onSelected: (_) => setState(() => _selectedSubject = s),
                          selectedColor: premium.deepTeal,
                          backgroundColor: Colors.white,
                          side: BorderSide(color: isSelected ? premium.deepTeal : AppColors.border),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 20),
                  ],
                  Text('Available Slots', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                  const SizedBox(height: 10),
                  if (_availableSlots.isEmpty)
                    PremiumCard(
                      animationIndex: 0,
                      padding: const EdgeInsets.all(20),
                      child: Center(
                        child: Text('No available slots right now.\nThe tutor has not set their availability yet.',
                            textAlign: TextAlign.center,
                            style: GoogleFonts.inter(fontSize: 14, color: AppColors.textSecondary, height: 1.5)),
                      ),
                    )
                  else
                    ...List.generate(_availableSlots.length, (i) {
                      final slot = _availableSlots[i];
                      final label = slot['label'] as String;
                      final isSelected = label == _selectedSlot;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: GestureDetector(
                          onTap: () => setState(() => _selectedSlot = label),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: isSelected ? premium.deepTeal.withValues(alpha: 0.08) : Colors.white,
                              border: Border.all(
                                color: isSelected ? premium.deepTeal : AppColors.border,
                                width: isSelected ? 2 : 1,
                              ),
                              borderRadius: BorderRadius.circular(premium.tileRadius),
                              boxShadow: isSelected ? [premium.softShadow] : null,
                            ),
                            child: Row(
                              children: [
                                Icon(Icons.schedule_rounded, color: isSelected ? premium.deepTeal : AppColors.textSecondary, size: 20),
                                const SizedBox(width: 12),
                                Text(label,
                                    style: GoogleFonts.inter(
                                        fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400,
                                        color: isSelected ? premium.deepTeal : premium.deepCharcoal)),
                                const Spacer(),
                                if (isSelected) Icon(Icons.check_circle_rounded, color: premium.deepTeal, size: 22),
                              ],
                            ),
                          ),
                        ).animate().fadeIn(delay: Duration(milliseconds: 50 * i), duration: 300.ms),
                      );
                    }),
                  const SizedBox(height: 24),
                ],
              ),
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
        child: Row(
          children: [
            Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('$rate INR', style: GoogleFonts.plusJakartaSans(fontSize: 22, fontWeight: FontWeight.w700, color: premium.deepTeal)),
                Text('per hour', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
              ],
            ),
            const SizedBox(width: 20),
            Expanded(
              child: ElevatedButton(
                onPressed: (_isBooking || _availableSlots.isEmpty) ? null : _bookLesson,
                style: ElevatedButton.styleFrom(
                  backgroundColor: premium.honeyGold,
                  foregroundColor: premium.deepCharcoal,
                  disabledBackgroundColor: AppColors.border,
                  elevation: 0,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                ),
                child: _isBooking
                    ? SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: premium.deepCharcoal, strokeWidth: 2))
                    : Text('Book Session', style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w600)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRateCard(EduBeesPremiumTheme premium, dynamic rate) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [premium.deepTeal.withValues(alpha: 0.08), premium.honeyGold.withValues(alpha: 0.08)],
        ),
        borderRadius: BorderRadius.circular(premium.cardRadius),
        border: Border.all(color: premium.deepTeal.withValues(alpha: 0.15)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text('$rate INR', style: GoogleFonts.plusJakartaSans(fontSize: 28, fontWeight: FontWeight.w700, color: premium.deepTeal)),
          Text(' /hour', style: GoogleFonts.inter(fontSize: 16, color: AppColors.textSecondary)),
        ],
      ),
    );
  }

  Widget _buildSection(EduBeesPremiumTheme premium, String title, String content) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
        const SizedBox(height: 8),
        Text(content, style: GoogleFonts.inter(fontSize: 15, color: AppColors.textSecondary, height: 1.6)),
      ],
    );
  }

  Widget _buildSubjects(EduBeesPremiumTheme premium, List<String> subjects) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Subjects', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8, runSpacing: 8,
          children: subjects.map((s) => Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            decoration: BoxDecoration(
              color: premium.deepTeal.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(premium.tileRadius),
            ),
            child: Text(s, style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w500, color: premium.deepTeal)),
          )).toList(),
        ),
      ],
    );
  }
}
