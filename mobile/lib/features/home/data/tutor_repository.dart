import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// Model
class Tutor {
  final String id;
  final String name;
  final String bio;
  final List<String> subjects;
  final double rating;
  final double hourlyRate;
  final String imageUrl;

  Tutor({
    required this.id,
    required this.name,
    required this.bio,
    required this.subjects,
    required this.rating,
    required this.hourlyRate,
    required this.imageUrl,
  });

  factory Tutor.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return Tutor(
      id: doc.id,
      // Map 'name' (from DB) or 'displayName' (Firebase Auth standard)
      name: data['name'] ?? data['displayName'] ?? 'Unknown Tutor',
      bio: data['bio'] ?? 'No bio available.',
      subjects: List<String>.from(data['subjects'] ?? ['General']),
      rating: (data['rating'] ?? 0.0).toDouble(),
      hourlyRate: (data['hourlyRate'] ?? 100).toDouble(),
      // Map 'imageUrl' or 'photoURL'
      imageUrl: data['imageUrl'] ?? data['photoURL'] ?? 'https://i.pravatar.cc/150?u=${doc.id}',
    );
  }
}

// Availability Model
class Slot {
  final String id;
  final DateTime startTime;
  final DateTime endTime;
  final bool isBooked;

  Slot({required this.id, required this.startTime, required this.endTime, required this.isBooked});

  factory Slot.fromFirestore(DocumentSnapshot doc) {
     final data = doc.data() as Map<String, dynamic>;
     return Slot(
       id: doc.id,
       startTime: DateTime.parse(data['startTime']),
       endTime: DateTime.parse(data['endTime']),
       isBooked: data['isBooked'] ?? false,
     );
  }
}

// Provider
final tutorListProvider = StreamProvider<List<Tutor>>((ref) {
  return FirebaseFirestore.instance
      .collection('users')
      .where('role', isEqualTo: 'tutor')
      .snapshots()
      .map((snapshot) =>
          snapshot.docs.map((doc) => Tutor.fromFirestore(doc)).toList());
});

final tutorAvailabilityProvider = FutureProvider.family<List<Slot>, String>((ref, tutorId) async {
    // For MVP, fetch availability directly from Firestore (read-only for students is safe)
    // In production, we might use the API if we have complex logic.
    final now = DateTime.now().toIso8601String();
    
    final snapshot = await FirebaseFirestore.instance
        .collection('users')
        .doc(tutorId)
        .collection('availability')
        .where('startTime', isGreaterThan: now)
        .where('isBooked', isEqualTo: false)
        .orderBy('startTime')
        .get();

    return snapshot.docs.map((doc) => Slot.fromFirestore(doc)).toList();
});
