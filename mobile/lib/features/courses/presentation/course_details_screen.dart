import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:go_router/go_router.dart';
import 'package:talimi_mobile/core/theme/app_theme.dart';
import 'package:talimi_mobile/features/courses/models/course.dart';
import 'package:talimi_mobile/l10n/app_localizations.dart';

class CourseDetailsScreen extends StatefulWidget {
  final String courseId;

  const CourseDetailsScreen({super.key, required this.courseId});

  @override
  State<CourseDetailsScreen> createState() => _CourseDetailsScreenState();
}

class _CourseDetailsScreenState extends State<CourseDetailsScreen> {
  bool _isLoading = true;
  bool _isEnrolling = false;
  Course? _course;
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetchCourseDetails();
  }

  Future<void> _fetchCourseDetails() async {
    try {
      final doc = await FirebaseFirestore.instance.collection('courses').doc(widget.courseId).get();
      if (doc.exists) {
        setState(() {
          _course = Course.fromMap(doc.data()!, doc.id);
          _isLoading = false;
        });
      } else {
        setState(() {
          _error = 'Course not found';
          _isLoading = false;
        });
      }
    } catch (e) {
      setState(() {
        _error = e.toString();
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;

    if (_isLoading) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    if (_error != null) {
      return Scaffold(
        appBar: AppBar(title: Text(l10n.courseDetails)),
        body: Center(child: Text(l10n.errorLoadingCourse(_error!))),
      );
    }

    if (_course == null) {
      return Scaffold(
        appBar: AppBar(title: Text(l10n.courseDetails)),
        body: const Center(child: Text('Course not found')),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.courseDetails),
        backgroundColor: AppTheme.primaryColor,
        foregroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              height: 200,
              width: double.infinity,
              decoration: BoxDecoration(
                color: Colors.grey[200],
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(Icons.class_, size: 64, color: Colors.grey),
            ),
            const SizedBox(height: 16),
            Text(
              _course!.title,
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Chip(label: Text(_course!.subject)),
                const SizedBox(width: 8),
                Chip(label: Text(_course!.level)),
              ],
            ),
            const SizedBox(height: 16),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  children: [
                    _buildInfoRow(context, l10n.courseCurriculum, _course!.curriculum),
                    const Divider(),
                    _buildInfoRow(context, l10n.coursePrice, '${_course!.price} ${_course!.currency}'),
                    const Divider(),
                    _buildInfoRow(context, l10n.courseTutor, _course!.tutorId), // Use Tutor Name if available
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _isEnrolling ? null : () => _handleEnrollment(context),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.primaryColor,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  disabledBackgroundColor: Colors.grey.shade300,
                ),
                child: _isEnrolling
                    ? const SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                        ),
                      )
                    : Text(
                        l10n.enrollNow,
                        style: const TextStyle(fontSize: 18, color: Colors.white),
                      ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _handleEnrollment(BuildContext context) async {
    final l10n = AppLocalizations.of(context)!;
    
    setState(() => _isEnrolling = true);
    
    try {
      // Get current user ID (from Firebase Auth)
      final user = FirebaseAuth.instance.currentUser;
      if (user == null) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(l10n.pleaseLoginFirst ?? 'Please login first')),
          );
          context.go('/login');
        }
        return;
      }

      // Create enrollment document
      await FirebaseFirestore.instance.collection('enrollments').add({
        'courseId': widget.courseId,
        'userId': user.uid,
        'enrolledAt': FieldValue.serverTimestamp(),
        'status': 'active',
        'progress': 0,
      });

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(l10n.enrollmentSuccess ?? 'Successfully enrolled!'),
            backgroundColor: Colors.green,
          ),
        );
        // Optionally navigate to course content or dashboard
        // context.go('/dashboard/courses');
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('${l10n.enrollmentError ?? 'Enrollment failed'}: ${e.toString()}'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isEnrolling = false);
      }
    }
  }

  Widget _buildInfoRow(BuildContext context, String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8.0),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: Colors.grey)),
          Text(value, style: const TextStyle(fontWeight: FontWeight.bold)),
        ],
      ),
    );
  }
}
