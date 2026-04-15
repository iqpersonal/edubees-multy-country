import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class BrowseCoursesScreen extends StatefulWidget {
  const BrowseCoursesScreen({super.key});

  @override
  State<BrowseCoursesScreen> createState() => _BrowseCoursesScreenState();
}

class _BrowseCoursesScreenState extends State<BrowseCoursesScreen> {
  List<Map<String, dynamic>> _courses = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadCourses();
  }

  Future<void> _loadCourses() async {
    try {
      final db = FirebaseFirestore.instance;
      final results = await Future.wait([
        db.collection('courses').where('status', isEqualTo: 'published').get(),
        db.collection('classes').get(),
      ]);
      final courses = results[0].docs.map((doc) {
        final data = doc.data(); data['id'] = doc.id; data['_source'] = 'courses'; return data;
      }).toList();
      final legacy = results[1].docs.map((doc) {
        final data = doc.data(); data['id'] = doc.id; data['_source'] = 'classes'; return data;
      }).toList();
      setState(() { _courses = [...courses, ...legacy]; _isLoading = false; });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Courses', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0,
        foregroundColor: premium.deepCharcoal,
      ),
      body: _isLoading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : _courses.isEmpty
              ? Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Icon(Icons.menu_book_outlined, size: 56, color: AppColors.textSecondary.withValues(alpha: 0.4)),
                  const SizedBox(height: 16),
                  Text('No courses available yet', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w600, color: AppColors.textSecondary)),
                ]))
              : RefreshIndicator(
                  color: premium.honeyGold,
                  onRefresh: _loadCourses,
                  child: ListView.builder(
                    padding: const EdgeInsets.fromLTRB(24, 8, 24, 100),
                    itemCount: _courses.length,
                    itemBuilder: (context, index) => Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: _CourseCard(
                        course: _courses[index],
                        index: index,
                        onTap: () => context.push('/courses/${_courses[index]['id']}'),
                      ),
                    ),
                  ),
                ),
    );
  }
}

class _CourseCard extends StatelessWidget {
  final Map<String, dynamic> course;
  final int index;
  final VoidCallback onTap;
  const _CourseCard({required this.course, required this.index, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final title = course['title'] ?? 'Untitled Course';
    final description = course['description'] ?? '';
    final subject = course['subject'] ?? '';
    final level = course['level'] ?? '';
    final price = course['price'] ?? 0;
    final currency = course['currency'] ?? 'INR';
    final lessonCount = course['lessonCount'] ?? 0;
    final creatorName = course['creatorName'] ?? course['tutorName'] ?? '';

    return PremiumCard(
      animationIndex: index,
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            height: 100,
            width: double.infinity,
            decoration: BoxDecoration(
              gradient: premium.headerGradient,
              borderRadius: BorderRadius.vertical(top: Radius.circular(premium.cardRadius)),
            ),
            child: Icon(Icons.menu_book_rounded, size: 40, color: Colors.white.withValues(alpha: 0.6)),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [
                  if (subject.isNotEmpty) Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(color: premium.deepTeal.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                    child: Text(subject, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: premium.deepTeal)),
                  ),
                  if (level.isNotEmpty) ...[
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(color: premium.deepCharcoal.withValues(alpha: 0.06), borderRadius: BorderRadius.circular(8)),
                      child: Text(level, style: GoogleFonts.inter(fontSize: 11, color: AppColors.textSecondary)),
                    ),
                  ],
                ]),
                const SizedBox(height: 12),
                Text(title, maxLines: 2, overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                if (description.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(description, maxLines: 2, overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
                ],
                const SizedBox(height: 14),
                Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                  Text('$price $currency',
                      style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepTeal)),
                  if (lessonCount > 0 || creatorName.isNotEmpty)
                    Text(lessonCount > 0 ? '$lessonCount lessons' : creatorName,
                        style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
                ]),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
