import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';

class DiscoverScreen extends StatefulWidget {
  const DiscoverScreen({super.key});
  @override
  State<DiscoverScreen> createState() => _DiscoverScreenState();
}

class _DiscoverScreenState extends State<DiscoverScreen> {
  List<Map<String, dynamic>> _tutors = [];
  List<Map<String, dynamic>> _courses = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final tutorSnap = await FirebaseFirestore.instance
          .collection('users')
          .where('role', whereIn: ['tutor', 'teacher'])
          .limit(10)
          .get();
      final courseSnap = await FirebaseFirestore.instance
          .collection('classes')
          .limit(10)
          .get();
      setState(() {
        _tutors = tutorSnap.docs.map((d) {
          final data = d.data(); data['id'] = d.id; return data;
        }).toList();
        _courses = courseSnap.docs.map((d) {
          final data = d.data(); data['id'] = d.id; return data;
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

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: SafeArea(
        top: false,
        child: _isLoading
            ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
            : CustomScrollView(
                slivers: [
                  SliverToBoxAdapter(child: _buildHero(premium)),
                  SliverToBoxAdapter(child: _buildCategories(premium)),
                  SliverToBoxAdapter(child: _buildSectionTitle('Top Tutors', Icons.school_rounded)),
                  SliverToBoxAdapter(child: _buildTutorCarousel(premium)),
                  SliverToBoxAdapter(child: _buildSectionTitle('Popular Courses', Icons.menu_book_rounded)),
                  SliverToBoxAdapter(child: _buildCourseCarousel(premium)),
                  SliverToBoxAdapter(child: _buildWhySection(premium)),
                  const SliverToBoxAdapter(child: SizedBox(height: 120)),
                ],
              ),
      ),
      bottomNavigationBar: _buildBottomBar(premium),
    );
  }

  Widget _buildHero(EduBeesPremiumTheme premium) {
    final topPadding = MediaQuery.of(context).padding.top;
    return Container(
      width: double.infinity,
      padding: EdgeInsets.only(top: topPadding + 24, left: 24, right: 24, bottom: 32),
      decoration: BoxDecoration(gradient: premium.headerGradient),
      child: CustomPaint(
        painter: HoneycombPainter(color: premium.honeyGold, hexSize: 30, opacity: 0.05),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Image.asset('assets/images/logo.png', height: 36),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                  decoration: BoxDecoration(
                    color: premium.honeyGold,
                    borderRadius: BorderRadius.circular(premium.tileRadius),
                  ),
                  child: Text('Sign In', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                ),
              ],
            ).animate().fadeIn(duration: 400.ms),
            const SizedBox(height: 32),
            Text('Learn from the\nBest Tutors',
              style: GoogleFonts.plusJakartaSans(fontSize: 34, fontWeight: FontWeight.w700, color: Colors.white, height: 1.2, letterSpacing: -0.01),
            ).animate().fadeIn(delay: 200.ms, duration: 500.ms).slideX(begin: -0.05, end: 0, duration: 500.ms),
            const SizedBox(height: 12),
            Text('Expert-led sessions across every subject',
              style: GoogleFonts.inter(fontSize: 16, color: Colors.white.withValues(alpha: 0.7)),
            ).animate().fadeIn(delay: 400.ms, duration: 500.ms),
            const SizedBox(height: 24),
            GestureDetector(
              onTap: () => context.push('/signup'),
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 16),
                decoration: BoxDecoration(
                  color: premium.honeyGold,
                  borderRadius: BorderRadius.circular(premium.tileRadius),
                ),
                child: Text('Get Started Free', textAlign: TextAlign.center,
                  style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
              ),
            ).animate().fadeIn(delay: 600.ms, duration: 500.ms).slideY(begin: 0.1, end: 0, duration: 500.ms),
          ],
        ),
      ),
    );
  }

  Widget _buildCategories(EduBeesPremiumTheme premium) {
    final cats = [
      ('Mathematics', Icons.calculate_rounded),
      ('Physics', Icons.science_rounded),
      ('Chemistry', Icons.biotech_rounded),
      ('Biology', Icons.eco_rounded),
      ('English', Icons.translate_rounded),
      ('CS', Icons.computer_rounded),
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 28, 24, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Browse by Subject', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 14),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: cats.map((c) => Chip(
              avatar: Icon(c.$2, size: 18, color: premium.deepTeal),
              label: Text(c.$1, style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w500)),
              backgroundColor: premium.deepTeal.withValues(alpha: 0.08),
              side: BorderSide.none,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
            )).toList(),
          ),
        ],
      ),
    );
  }

  Widget _buildSectionTitle(String title, IconData icon) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 12),
      child: Row(
        children: [
          Icon(icon, color: premium.deepTeal, size: 22),
          const SizedBox(width: 8),
          Text(title, style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
        ],
      ),
    );
  }

  Widget _buildTutorCarousel(EduBeesPremiumTheme premium) {
    if (_tutors.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24),
        child: Text('No tutors available yet', style: GoogleFonts.inter(color: AppColors.textSecondary)),
      );
    }
    return SizedBox(
      height: 200,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 24),
        itemCount: _tutors.length,
        itemBuilder: (context, i) {
          final t = _tutors[i];
          final name = t['name'] ?? 'Tutor';
          final subjects = (t['subjects'] as List?)?.take(2).join(', ') ?? '';
          final rating = (t['rating'] ?? 0).toString();
          return Padding(
            padding: const EdgeInsets.only(right: 14),
            child: PremiumCard(
              animationIndex: i,
              width: 170,
              padding: const EdgeInsets.all(16),
              onTap: () => context.push('/login'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(
                    radius: 28,
                    backgroundColor: premium.deepTeal.withValues(alpha: 0.1),
                    child: Text(name[0].toUpperCase(), style: GoogleFonts.plusJakartaSans(fontSize: 22, fontWeight: FontWeight.w700, color: premium.deepTeal)),
                  ),
                  const SizedBox(height: 12),
                  Text(name, style: GoogleFonts.plusJakartaSans(fontSize: 15, fontWeight: FontWeight.w600, color: premium.deepCharcoal), maxLines: 1, overflow: TextOverflow.ellipsis),
                  const SizedBox(height: 4),
                  Text(subjects, style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary), maxLines: 1, overflow: TextOverflow.ellipsis),
                  const Spacer(),
                  Row(children: [
                    Icon(Icons.star_rounded, size: 16, color: premium.honeyGold),
                    const SizedBox(width: 4),
                    Text(rating, style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                  ]),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildCourseCarousel(EduBeesPremiumTheme premium) {
    if (_courses.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24),
        child: Text('No courses available yet', style: GoogleFonts.inter(color: AppColors.textSecondary)),
      );
    }
    return SizedBox(
      height: 160,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 24),
        itemCount: _courses.length,
        itemBuilder: (context, i) {
          final c = _courses[i];
          final title = c['title'] ?? c['subject'] ?? 'Course';
          final teacher = c['teacherName'] ?? '';
          return Padding(
            padding: const EdgeInsets.only(right: 14),
            child: PremiumCard(
              animationIndex: i,
              width: 220,
              padding: const EdgeInsets.all(16),
              onTap: () => context.push('/login'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: premium.deepTeal.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text('Course', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: premium.deepTeal)),
                  ),
                  const SizedBox(height: 12),
                  Text(title, style: GoogleFonts.plusJakartaSans(fontSize: 15, fontWeight: FontWeight.w600, color: premium.deepCharcoal), maxLines: 2, overflow: TextOverflow.ellipsis),
                  const Spacer(),
                  Text(teacher, style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary), maxLines: 1),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildWhySection(EduBeesPremiumTheme premium) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 32, 24, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Why EduBees?', style: GoogleFonts.plusJakartaSans(fontSize: 20, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 16),
          ...[
            ('Verified Expert Tutors', Icons.verified_rounded, 'All tutors are screened and verified'),
            ('Live Interactive Classes', Icons.videocam_rounded, 'HD video with real-time tools'),
            ('AI Learning Assistant', Icons.psychology_rounded, 'Personalized homework help and quizzes'),
          ].asMap().entries.map((e) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: PremiumCard(
              animationIndex: e.key,
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    width: 44, height: 44,
                    decoration: BoxDecoration(
                      color: premium.deepTeal.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(e.value.$2, color: premium.deepTeal, size: 22),
                  ),
                  const SizedBox(width: 14),
                  Expanded(child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(e.value.$1, style: GoogleFonts.plusJakartaSans(fontSize: 15, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                      const SizedBox(height: 2),
                      Text(e.value.$3, style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
                    ],
                  )),
                ],
              ),
            ),
          )),
        ],
      ),
    );
  }

  Widget _buildBottomBar(EduBeesPremiumTheme premium) {
    return Container(
      padding: EdgeInsets.only(left: 24, right: 24, bottom: MediaQuery.of(context).padding.bottom + 12, top: 12),
      decoration: BoxDecoration(
        color: premium.deepCharcoal,
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.15), blurRadius: 20, offset: const Offset(0, -4))],
      ),
      child: Row(
        children: [
          Expanded(
            child: ElevatedButton(
              onPressed: () => context.push('/login'),
              style: ElevatedButton.styleFrom(
                backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                elevation: 0,
              ),
              child: Text('Sign In', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 15)),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: OutlinedButton(
              onPressed: () => context.push('/signup'),
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                side: BorderSide(color: Colors.white.withValues(alpha: 0.3)),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: Text('Sign Up', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 15)),
            ),
          ),
        ],
      ),
    );
  }
}
