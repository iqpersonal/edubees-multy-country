import 'package:cloud_firestore/cloud_firestore.dart';

class UserModel {
  final String uid;
  final String name;
  final String email;
  final String role;
  final bool verified;
  final String verificationStatus;
  final List<String> subjects;
  final List<String> curriculums;
  final String education;
  final int yearsOfExperience;
  final String bio;
  final String mobileNumber;
  final DateTime createdAt;
  final DateTime updatedAt;

  // Creator profile fields
  final String? brandName;
  final String? tagline;
  final String? profileBanner;
  final Map<String, String> socialLinks;
  final List<String> categories;
  final bool isCreatorVerified;
  final String? creatorSince;
  final String subscriptionTier;

  UserModel({
    required this.uid,
    required this.name,
    required this.email,
    required this.role,
    this.verified = false,
    this.verificationStatus = 'pending',
    this.subjects = const [],
    this.curriculums = const [],
    this.education = '',
    this.yearsOfExperience = 0,
    this.bio = '',
    this.mobileNumber = '',
    required this.createdAt,
    required this.updatedAt,
    // Creator fields
    this.brandName,
    this.tagline,
    this.profileBanner,
    this.socialLinks = const {},
    this.categories = const [],
    this.isCreatorVerified = false,
    this.creatorSince,
    this.subscriptionTier = 'free',
  });

  factory UserModel.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return UserModel(
      uid: doc.id,
      name: data['name'] ?? '',
      email: data['email'] ?? '',
      role: data['role'] ?? 'student',
      verified: data['verified'] ?? false,
      verificationStatus: data['verificationStatus'] ?? 'pending',
      subjects: List<String>.from(data['subjects'] ?? []),
      curriculums: List<String>.from(data['curriculums'] ?? []),
      education: data['education'] ?? '',
      yearsOfExperience: data['yearsOfExperience'] ?? 0,
      bio: data['bio'] ?? '',
      mobileNumber: data['mobileNumber'] ?? '',
      createdAt: _parseDate(data['createdAt']),
      updatedAt: _parseDate(data['updatedAt']),
      // Creator fields
      brandName: data['brandName'],
      tagline: data['tagline'],
      profileBanner: data['profileBanner'],
      socialLinks: Map<String, String>.from(data['socialLinks'] ?? {}),
      categories: List<String>.from(data['categories'] ?? []),
      isCreatorVerified: data['isCreatorVerified'] ?? false,
      creatorSince: data['creatorSince'],
      subscriptionTier: data['subscriptionTier'] ?? 'free',
    );
  }

  static DateTime _parseDate(dynamic value) {
    if (value is Timestamp) return value.toDate();
    if (value is String) return DateTime.tryParse(value) ?? DateTime.now();
    return DateTime.now();
  }

  Map<String, dynamic> toMap() {
    return {
      'uid': uid,
      'name': name,
      'email': email,
      'role': role,
      'verified': verified,
      'verificationStatus': verificationStatus,
      'subjects': subjects,
      'curriculums': curriculums,
      'education': education,
      'yearsOfExperience': yearsOfExperience,
      'bio': bio,
      'mobileNumber': mobileNumber,
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
      if (brandName != null) 'brandName': brandName,
      if (tagline != null) 'tagline': tagline,
      if (profileBanner != null) 'profileBanner': profileBanner,
      if (socialLinks.isNotEmpty) 'socialLinks': socialLinks,
      if (categories.isNotEmpty) 'categories': categories,
      'isCreatorVerified': isCreatorVerified,
      if (creatorSince != null) 'creatorSince': creatorSince,
      'subscriptionTier': subscriptionTier,
    };
  }

  bool get isStudent => role == 'student';
  bool get isTutor => role == 'tutor' || role == 'teacher';
  bool get isCreator => role == 'creator';
  bool get isCreatorOrTutor => isCreator || isTutor;
  bool get isAdmin => role == 'admin' || role == 'school-admin' || role == 'super-admin';
  bool get isSuperAdmin => role == 'super-admin';
}