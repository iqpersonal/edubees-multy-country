import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class BrowseTutorsScreen extends StatefulWidget {
  const BrowseTutorsScreen({super.key});

  @override
  State<BrowseTutorsScreen> createState() => _BrowseTutorsScreenState();
}

class _BrowseTutorsScreenState extends State<BrowseTutorsScreen> {
  final _searchController = TextEditingController();
  List<Map<String, dynamic>> _tutors = [];
  List<Map<String, dynamic>> _filtered = [];
  bool _isLoading = true;
  String? _selectedSubject;

  final List<String> _subjectFilters = [
    'All', 'Mathematics', 'Science', 'English', 'Arabic',
    'Physics', 'Chemistry', 'Biology',
  ];

  @override
  void initState() {
    super.initState();
    _loadTutors();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadTutors() async {
    try {
      final snapshot = await FirebaseFirestore.instance
          .collection('users')
          .where('role', whereIn: ['tutor', 'teacher'])
          .get();
      final tutors = snapshot.docs.map((doc) {
        final data = doc.data();
        data['id'] = doc.id;
        return data;
      }).toList();
      setState(() {
        _tutors = tutors;
        _filtered = tutors;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  void _applyFilters() {
    final query = _searchController.text.toLowerCase();
    setState(() {
      _filtered = _tutors.where((t) {
        final name = (t['name'] ?? '').toString().toLowerCase();
        final bio = (t['bio'] ?? '').toString().toLowerCase();
        final subjects = (t['subjects'] as List?)?.join(' ').toLowerCase() ?? '';
        final matchesSearch = query.isEmpty ||
            name.contains(query) || bio.contains(query) || subjects.contains(query);
        final matchesSubject = _selectedSubject == null ||
            _selectedSubject == 'All' ||
            (t['subjects'] as List?)?.contains(_selectedSubject) == true;
        return matchesSearch && matchesSubject;
      }).toList();
    });
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Find a Tutor',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        foregroundColor: premium.deepCharcoal,
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(24, 8, 24, 12),
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(premium.tileRadius),
                boxShadow: [premium.softShadow],
              ),
              child: TextField(
                controller: _searchController,
                onChanged: (_) => _applyFilters(),
                style: GoogleFonts.inter(fontSize: 15),
                decoration: InputDecoration(
                  hintText: 'Search by name, subject...',
                  hintStyle: GoogleFonts.inter(color: AppColors.textSecondary),
                  prefixIcon: Icon(Icons.search_rounded, color: premium.deepTeal),
                  suffixIcon: _searchController.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear_rounded, size: 20),
                          onPressed: () { _searchController.clear(); _applyFilters(); })
                      : null,
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                ),
              ),
            ),
          ),
          SizedBox(
            height: 42,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 24),
              itemCount: _subjectFilters.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final subject = _subjectFilters[index];
                final isSelected = _selectedSubject == subject ||
                    (subject == 'All' && _selectedSubject == null);
                return FilterChip(
                  label: Text(subject,
                      style: GoogleFonts.inter(
                          fontSize: 13,
                          fontWeight: FontWeight.w500,
                          color: isSelected ? Colors.white : premium.deepCharcoal)),
                  selected: isSelected,
                  onSelected: (_) {
                    setState(() => _selectedSubject = subject == 'All' ? null : subject);
                    _applyFilters();
                  },
                  selectedColor: premium.deepTeal,
                  backgroundColor: Colors.white,
                  side: BorderSide(
                      color: isSelected ? premium.deepTeal : AppColors.border),
                  checkmarkColor: Colors.white,
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(premium.tileRadius)),
                );
              },
            ),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: _isLoading
                ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
                : _filtered.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.search_off_rounded, size: 56, color: AppColors.textSecondary.withValues(alpha: 0.4)),
                            const SizedBox(height: 16),
                            Text('No tutors found',
                                style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w600, color: AppColors.textSecondary)),
                          ],
                        ),
                      )
                    : RefreshIndicator(
                        color: premium.honeyGold,
                        onRefresh: _loadTutors,
                        child: ListView.builder(
                          padding: const EdgeInsets.fromLTRB(24, 8, 24, 100),
                          itemCount: _filtered.length,
                          itemBuilder: (context, index) => Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: _TutorCard(
                              tutor: _filtered[index],
                              index: index,
                              onTap: () => context.push('/tutors/${_filtered[index]['id']}'),
                            ),
                          ),
                        ),
                      ),
          ),
        ],
      ),
    );
  }
}

class _TutorCard extends StatelessWidget {
  final Map<String, dynamic> tutor;
  final int index;
  final VoidCallback onTap;

  const _TutorCard({required this.tutor, required this.index, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final name = tutor['name'] ?? 'Unknown';
    final bio = tutor['bio'] ?? '';
    final rate = tutor['hourlyRate'] ?? 0;
    final rating = (tutor['rating'] ?? 0).toDouble();
    final subjects = (tutor['subjects'] as List?)?.cast<String>() ?? [];
    final isVerified = tutor['isVerified'] == true;

    return PremiumCard(
      animationIndex: index,
      onTap: onTap,
      padding: const EdgeInsets.all(16),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: premium.honeyGold, width: 2.5),
            ),
            child: CircleAvatar(
              radius: 28,
              backgroundColor: premium.deepTeal.withValues(alpha: 0.1),
              child: Text(
                  name.isNotEmpty ? name[0].toUpperCase() : '?',
                  style: GoogleFonts.plusJakartaSans(fontSize: 22, fontWeight: FontWeight.w700, color: premium.deepTeal)),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(name,
                          style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                    ),
                    if (isVerified)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: AppColors.success.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text('VERIFIED',
                            style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w700, color: AppColors.success, letterSpacing: 0.5)),
                      ),
                  ],
                ),
                if (rating > 0) ...[
                  const SizedBox(height: 6),
                  Row(children: [
                    Icon(Icons.star_rounded, color: premium.honeyGold, size: 16),
                    const SizedBox(width: 4),
                    Text(rating.toStringAsFixed(1),
                        style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                  ]),
                ],
                if (bio.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(bio, maxLines: 2, overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
                ],
                if (subjects.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6, runSpacing: 6,
                    children: subjects.take(3).map((s) => Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: premium.deepTeal.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(s, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w500, color: premium.deepTeal)),
                    )).toList(),
                  ),
                ],
                const SizedBox(height: 10),
                Row(
                  children: [
                    if (rate > 0) Text('$rate INR/hr',
                        style: GoogleFonts.plusJakartaSans(fontSize: 14, fontWeight: FontWeight.w600, color: premium.deepTeal)),
                    const Spacer(),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                      decoration: BoxDecoration(
                        color: premium.honeyGold,
                        borderRadius: BorderRadius.circular(premium.tileRadius),
                      ),
                      child: Text('Book',
                          style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
