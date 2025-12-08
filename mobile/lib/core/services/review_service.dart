import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';

class ReviewService {
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;

  /// Submit a review for a tutor
  Future<void> submitReview({
    required String tutorId,
    required String studentId,
    required String studentName,
    required int rating,
    required String comment,
  }) async {
    // Check if student has already reviewed this tutor
    final existingReview = await _firestore
        .collection('reviews')
        .where('tutorId', isEqualTo: tutorId)
        .where('studentId', isEqualTo: studentId)
        .get();

    if (existingReview.docs.isNotEmpty) {
      throw Exception('You have already reviewed this tutor');
    }

    // Add review
    await _firestore.collection('reviews').add({
      'tutorId': tutorId,
      'studentId': studentId,
      'studentName': studentName,
      'rating': rating,
      'comment': comment,
      'createdAt': FieldValue.serverTimestamp(),
    });

    // Update tutor's rating
    await _updateTutorRating(tutorId);
  }

  /// Get reviews for a tutor
  Stream<List<Review>> getTutorReviews(String tutorId, {int limit = 10}) {
    return _firestore
        .collection('reviews')
        .where('tutorId', isEqualTo: tutorId)
        .orderBy('createdAt', descending: true)
        .limit(limit)
        .snapshots()
        .map((snapshot) {
      return snapshot.docs.map((doc) {
        final data = doc.data();
        return Review(
          id: doc.id,
          tutorId: data['tutorId'],
          studentId: data['studentId'],
          studentName: data['studentName'],
          rating: data['rating'],
          comment: data['comment'],
          createdAt: (data['createdAt'] as Timestamp?)?.toDate() ?? DateTime.now(),
        );
      }).toList();
    });
  }

  /// Get review statistics for a tutor
  Future<ReviewStats> getTutorReviewStats(String tutorId) async {
    final snapshot = await _firestore
        .collection('reviews')
        .where('tutorId', isEqualTo: tutorId)
        .get();

    if (snapshot.docs.isEmpty) {
      return ReviewStats(
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: {5: 0, 4: 0, 3: 0, 2: 0, 1: 0},
      );
    }

    int totalRating = 0;
    Map<int, int> distribution = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};

    for (var doc in snapshot.docs) {
      final rating = doc.data()['rating'] as int;
      totalRating += rating;
      distribution[rating] = (distribution[rating] ?? 0) + 1;
    }

    final totalReviews = snapshot.docs.length;
    final averageRating = totalRating / totalReviews;

    return ReviewStats(
      averageRating: averageRating,
      totalReviews: totalReviews,
      ratingDistribution: distribution,
    );
  }

  /// Update tutor's overall rating based on all reviews
  Future<void> _updateTutorRating(String tutorId) async {
    final stats = await getTutorReviewStats(tutorId);
    
    await _firestore.collection('users').doc(tutorId).update({
      'rating': stats.averageRating,
      'totalReviews': stats.totalReviews,
    });
  }

  /// Check if a student has already reviewed a tutor
  Future<bool> hasUserReviewedTutor(String tutorId, String studentId) async {
    final snapshot = await _firestore
        .collection('reviews')
        .where('tutorId', isEqualTo: tutorId)
        .where('studentId', isEqualTo: studentId)
        .get();

    return snapshot.docs.isNotEmpty;
  }
}

class Review {
  final String id;
  final String tutorId;
  final String studentId;
  final String studentName;
  final int rating;
  final String comment;
  final DateTime createdAt;

  Review({
    required this.id,
    required this.tutorId,
    required this.studentId,
    required this.studentName,
    required this.rating,
    required this.comment,
    required this.createdAt,
  });
}

class ReviewStats {
  final double averageRating;
  final int totalReviews;
  final Map<int, int> ratingDistribution;

  ReviewStats({
    required this.averageRating,
    required this.totalReviews,
    required this.ratingDistribution,
  });
}
