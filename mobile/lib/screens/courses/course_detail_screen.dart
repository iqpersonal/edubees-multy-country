import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../core/models/course_model.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';

class CourseDetailScreen extends StatefulWidget {
  final String courseId;
  const CourseDetailScreen({super.key, required this.courseId});
  @override
  State<CourseDetailScreen> createState() => _CourseDetailScreenState();
}

class _CourseDetailScreenState extends State<CourseDetailScreen> {
  CourseModel? _course;
  List<SectionModel> _sections = [];
  EnrollmentModel? _enrollment;
  LessonModel? _activeLesson;
  bool _isLoading = true;
  Set<String> _expandedSections = {};

  @override
  void initState() {
    super.initState();
    _loadCourse();
  }

  Future<void> _loadCourse() async {
    try {
      final db = FirebaseFirestore.instance;
      var courseDoc = await db.collection('courses').doc(widget.courseId).get();
      if (!courseDoc.exists) {
        courseDoc = await db.collection('classes').doc(widget.courseId).get();
        if (!courseDoc.exists) { if (mounted) setState(() => _isLoading = false); return; }
      }
      final course = CourseModel.fromFirestore(courseDoc);
      final secSnap = await db.collection('courses').doc(widget.courseId).collection('sections').orderBy('order').get();
      final sections = <SectionModel>[];
      for (final secDoc in secSnap.docs) {
        final lessonSnap = await db.collection('courses').doc(widget.courseId).collection('sections').doc(secDoc.id).collection('lessons').orderBy('order').get();
        final lessons = lessonSnap.docs.map((l) => LessonModel.fromFirestore(l)).toList();
        sections.add(SectionModel.fromFirestore(secDoc, lessons: lessons));
      }
      final user = FirebaseAuth.instance.currentUser;
      EnrollmentModel? enrollment;
      if (user != null) {
        final enrollDoc = await db.collection('courses').doc(widget.courseId).collection('enrollments').doc(user.uid).get();
        if (enrollDoc.exists) enrollment = EnrollmentModel.fromFirestore(enrollDoc);
      }
      if (mounted) {
        setState(() {
          _course = course; _sections = sections; _enrollment = enrollment; _isLoading = false;
          if (sections.isNotEmpty) _expandedSections = {sections.first.id};
        });
      }
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _enroll() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;
    final now = DateTime.now().toIso8601String();
    await FirebaseFirestore.instance.collection('courses').doc(widget.courseId).collection('enrollments').doc(user.uid).set({
      'userId': user.uid, 'courseId': widget.courseId, 'completedLessons': [], 'progress': 0, 'enrolledAt': now, 'lastAccessedAt': now,
    });
    if (mounted) setState(() => _enrollment = EnrollmentModel(userId: user.uid, courseId: widget.courseId, enrolledAt: now, lastAccessedAt: now));
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    if (_isLoading) return Scaffold(backgroundColor: premium.softIvory, body: Center(child: CircularProgressIndicator(color: premium.deepTeal)));
    if (_course == null) return Scaffold(backgroundColor: premium.softIvory, appBar: AppBar(backgroundColor: Colors.transparent, elevation: 0), body: Center(child: Text('Course not found', style: GoogleFonts.inter())));
    if (_activeLesson != null) return _buildLessonPlayer(premium);
    return _buildCourseOverview(premium);
  }

  Widget _buildLessonPlayer(EduBeesPremiumTheme premium) {
    final lesson = _activeLesson!;
    final isCompleted = _enrollment?.isLessonCompleted(lesson.id) ?? false;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text(lesson.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal,
        leading: IconButton(icon: const Icon(Icons.arrow_back_rounded), onPressed: () => setState(() => _activeLesson = null)),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (lesson.type == 'video' && lesson.videoUrl != null && lesson.videoUrl!.isNotEmpty)
              Container(
                height: 220,
                decoration: BoxDecoration(color: premium.deepCharcoal, borderRadius: BorderRadius.circular(premium.cardRadius)),
                child: Center(child: Icon(Icons.play_circle_outline_rounded, size: 64, color: Colors.white.withValues(alpha: 0.8))),
              ),
            if (lesson.type == 'text' && lesson.content != null)
              PremiumCard(animationIndex: 0, padding: const EdgeInsets.all(20), child: Text(lesson.content!, style: GoogleFonts.inter(fontSize: 15, height: 1.7, color: premium.deepCharcoal))),
            if (lesson.type == 'assignment' && lesson.assignmentPrompt != null)
              PremiumCard(
                animationIndex: 0,
                padding: const EdgeInsets.all(20),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('Assignment', style: GoogleFonts.plusJakartaSans(fontSize: 20, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                  const SizedBox(height: 12),
                  Text(lesson.assignmentPrompt!, style: GoogleFonts.inter(fontSize: 15, color: AppColors.textSecondary, height: 1.6)),
                  if (_enrollment != null) ...[
                    const SizedBox(height: 20),
                    TextField(maxLines: 6, style: GoogleFonts.inter(), decoration: InputDecoration(hintText: 'Write your answer...', hintStyle: GoogleFonts.inter(color: AppColors.textSecondary), border: OutlineInputBorder(borderRadius: BorderRadius.circular(premium.tileRadius)))),
                  ],
                ]),
              ),
            if (lesson.type == 'quiz' && lesson.quizQuestions != null && lesson.quizQuestions!.isNotEmpty)
              PremiumCard(
                animationIndex: 0,
                padding: const EdgeInsets.all(20),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('Quiz', style: GoogleFonts.plusJakartaSans(fontSize: 20, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                  const SizedBox(height: 16),
                  ...lesson.quizQuestions!.asMap().entries.map((entry) {
                    final q = entry.value;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 20),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Q${entry.key + 1}: ${q.question}', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 15, color: premium.deepCharcoal)),
                        const SizedBox(height: 10),
                        ...q.options.asMap().entries.map((opt) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Container(
                            width: double.infinity,
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                            decoration: BoxDecoration(color: premium.deepTeal.withValues(alpha: 0.04), borderRadius: BorderRadius.circular(premium.tileRadius), border: Border.all(color: AppColors.border)),
                            child: Text(opt.value, style: GoogleFonts.inter(fontSize: 14, color: premium.deepCharcoal)),
                          ),
                        )),
                      ]),
                    );
                  }),
                ]),
              ),
            const SizedBox(height: 100),
          ],
        ),
      ),
      bottomNavigationBar: _enrollment != null
          ? Container(
              padding: EdgeInsets.only(left: 24, right: 24, bottom: MediaQuery.of(context).padding.bottom + 12, top: 12),
              decoration: BoxDecoration(color: Colors.white, boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 20, offset: const Offset(0, -4))]),
              child: ElevatedButton(
                onPressed: isCompleted ? null : () { ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Lesson marked as complete!'))); },
                style: ElevatedButton.styleFrom(
                  backgroundColor: isCompleted ? AppColors.success : premium.honeyGold,
                  foregroundColor: isCompleted ? Colors.white : premium.deepCharcoal,
                  disabledBackgroundColor: AppColors.success.withValues(alpha: 0.7),
                  elevation: 0, padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                ),
                child: Text(isCompleted ? 'Completed' : 'Mark as Complete', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 16)),
              ),
            )
          : null,
    );
  }

  Widget _buildCourseOverview(EduBeesPremiumTheme premium) {
    final c = _course!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 200, pinned: true,
            backgroundColor: premium.deepTeal, foregroundColor: Colors.white,
            flexibleSpace: FlexibleSpaceBar(
              title: Text(c.title, style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w600), maxLines: 1, overflow: TextOverflow.ellipsis),
              background: Container(
                decoration: BoxDecoration(gradient: premium.headerGradient),
                child: CustomPaint(
                  painter: HoneycombPainter(color: premium.honeyGold, hexSize: 30, opacity: 0.05),
                  child: Center(child: Icon(Icons.menu_book_rounded, size: 48, color: Colors.white.withValues(alpha: 0.3))),
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  if (c.subject.isNotEmpty) Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(color: premium.deepTeal.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                    child: Text(c.subject, style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: premium.deepTeal, fontSize: 12)),
                  ),
                  if (c.level.isNotEmpty) ...[const SizedBox(width: 8), Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(color: premium.deepCharcoal.withValues(alpha: 0.06), borderRadius: BorderRadius.circular(8)),
                    child: Text(c.level, style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 12)),
                  )],
                ]).animate().fadeIn(duration: 400.ms),
                const SizedBox(height: 14),
                Row(children: [
                  Icon(Icons.person_outline_rounded, size: 16, color: AppColors.textSecondary),
                  const SizedBox(width: 4),
                  Text(c.creatorName, style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
                  const SizedBox(width: 16),
                  Icon(Icons.menu_book_outlined, size: 16, color: AppColors.textSecondary),
                  const SizedBox(width: 4),
                  Text('${c.lessonCount} lessons', style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
                  const SizedBox(width: 16),
                  Icon(Icons.access_time_rounded, size: 16, color: AppColors.textSecondary),
                  const SizedBox(width: 4),
                  Text(c.durationDisplay, style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
                ]),
                const SizedBox(height: 24),
                _buildEnrollCard(premium, c).animate().fadeIn(delay: 100.ms, duration: 400.ms).slideY(begin: 0.05, end: 0),
                if (c.whatYouLearn.isNotEmpty) ...[
                  const SizedBox(height: 28),
                  Text('What You Will Learn', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                  const SizedBox(height: 12),
                  ...c.whatYouLearn.asMap().entries.map((e) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Icon(Icons.check_circle_rounded, color: AppColors.success, size: 18),
                      const SizedBox(width: 10),
                      Expanded(child: Text(e.value, style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 14))),
                    ]),
                  ).animate().fadeIn(delay: Duration(milliseconds: 200 + e.key * 80), duration: 300.ms)),
                ],
                const SizedBox(height: 28),
                Text('Course Content', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                const SizedBox(height: 4),
                Text('${_sections.length} sections, ${c.lessonCount} lessons, ${c.durationDisplay}', style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
                const SizedBox(height: 14),
                ..._sections.asMap().entries.map((e) => _buildSectionTile(premium, e.value, e.key)),
                if (c.description.isNotEmpty) ...[
                  const SizedBox(height: 28),
                  Text('About this Course', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                  const SizedBox(height: 8),
                  Text(c.description, style: GoogleFonts.inter(fontSize: 15, color: AppColors.textSecondary, height: 1.6)),
                ],
                if (c.requirements.isNotEmpty) ...[
                  const SizedBox(height: 28),
                  Text('Requirements', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
                  const SizedBox(height: 8),
                  ...c.requirements.map((r) => Padding(padding: const EdgeInsets.only(bottom: 6), child: Row(children: [
                    Icon(Icons.circle, size: 6, color: AppColors.textSecondary),
                    const SizedBox(width: 10),
                    Expanded(child: Text(r, style: GoogleFonts.inter(color: AppColors.textSecondary))),
                  ]))),
                ],
                const SizedBox(height: 40),
              ]),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEnrollCard(EduBeesPremiumTheme premium, CourseModel c) {
    return PremiumCard(
      animationIndex: 0,
      padding: const EdgeInsets.all(20),
      child: Column(children: [
        if (_enrollment != null) ...[
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Text('Progress', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
            Text('${_enrollment!.progress}%', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepTeal)),
          ]),
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(6),
            child: LinearProgressIndicator(
              value: _enrollment!.progress / 100,
              backgroundColor: premium.deepTeal.withValues(alpha: 0.1),
              color: premium.deepTeal, minHeight: 8,
            ),
          ),
          const SizedBox(height: 18),
          SizedBox(width: double.infinity, child: ElevatedButton(
            onPressed: () { final first = _sections.isNotEmpty && _sections.first.lessons.isNotEmpty ? _sections.first.lessons.first : null; if (first != null) setState(() => _activeLesson = first); },
            style: ElevatedButton.styleFrom(
              backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal, elevation: 0,
              padding: const EdgeInsets.symmetric(vertical: 16),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
            ),
            child: Text('Continue Learning', style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w600)),
          )),
        ] else ...[
          Text('${c.price} ${c.currency}', style: GoogleFonts.plusJakartaSans(fontSize: 28, fontWeight: FontWeight.w700, color: premium.deepTeal)),
          const SizedBox(height: 18),
          SizedBox(width: double.infinity, child: ElevatedButton(
            onPressed: _enroll,
            style: ElevatedButton.styleFrom(
              backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal, elevation: 0,
              padding: const EdgeInsets.symmetric(vertical: 16),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
            ),
            child: Text('Enroll Now', style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w600)),
          )),
        ],
      ]),
    );
  }

  Widget _buildSectionTile(EduBeesPremiumTheme premium, SectionModel sec, int index) {
    final isExpanded = _expandedSections.contains(sec.id);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(premium.tileRadius),
          border: Border.all(color: AppColors.border),
        ),
        child: Column(children: [
          InkWell(
            onTap: () => setState(() { isExpanded ? _expandedSections.remove(sec.id) : _expandedSections.add(sec.id); }),
            borderRadius: BorderRadius.vertical(top: Radius.circular(premium.tileRadius)),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(children: [
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(sec.title, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                  const SizedBox(height: 2),
                  Text('${sec.lessonCount} lessons', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
                ])),
                Icon(isExpanded ? Icons.expand_less_rounded : Icons.expand_more_rounded, color: AppColors.textSecondary),
              ]),
            ),
          ),
          if (isExpanded) ...sec.lessons.map((lesson) {
            final canAccess = lesson.isFree || _enrollment != null;
            final isCompleted = _enrollment?.isLessonCompleted(lesson.id) ?? false;
            final icon = lesson.type == 'video' ? Icons.play_circle_outline_rounded : lesson.type == 'text' ? Icons.article_outlined : lesson.type == 'quiz' ? Icons.quiz_outlined : Icons.assignment_outlined;
            return InkWell(
              onTap: canAccess ? () => setState(() => _activeLesson = lesson) : null,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                decoration: BoxDecoration(border: Border(top: BorderSide(color: AppColors.border.withValues(alpha: 0.5)))),
                child: Row(children: [
                  Icon(isCompleted ? Icons.check_circle_rounded : icon, size: 20, color: isCompleted ? AppColors.success : premium.deepTeal.withValues(alpha: 0.5)),
                  const SizedBox(width: 12),
                  Expanded(child: Text(lesson.title, style: GoogleFonts.inter(fontSize: 14, color: canAccess ? premium.deepCharcoal : AppColors.textSecondary.withValues(alpha: 0.5)))),
                  if (lesson.isFree) Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(color: AppColors.success.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(6)),
                    child: Text('Free', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w700, color: AppColors.success)),
                  ),
                  if (!canAccess) Icon(Icons.lock_outline_rounded, size: 16, color: AppColors.textSecondary.withValues(alpha: 0.4)),
                  if (lesson.estimatedMinutes > 0) ...[const SizedBox(width: 8), Text('${lesson.estimatedMinutes}m', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary))],
                ]),
              ),
            );
          }),
        ]),
      ).animate().fadeIn(delay: Duration(milliseconds: 100 * index), duration: 300.ms),
    );
  }
}
