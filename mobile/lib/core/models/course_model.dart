import 'package:cloud_firestore/cloud_firestore.dart';

class LessonModel {
  final String id;
  final String sectionId;
  final String courseId;
  final String title;
  final String type; // video, text, quiz, assignment
  final int order;
  final String? videoUrl;
  final int? videoDuration;
  final String? content;
  final List<QuizQuestion>? quizQuestions;
  final int? passingScore;
  final String? assignmentPrompt;
  final int? maxScore;
  final bool isFree;
  final int estimatedMinutes;

  LessonModel({
    required this.id,
    required this.sectionId,
    required this.courseId,
    required this.title,
    required this.type,
    required this.order,
    this.videoUrl,
    this.videoDuration,
    this.content,
    this.quizQuestions,
    this.passingScore,
    this.assignmentPrompt,
    this.maxScore,
    this.isFree = false,
    this.estimatedMinutes = 0,
  });

  factory LessonModel.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return LessonModel(
      id: doc.id,
      sectionId: data['sectionId'] ?? '',
      courseId: data['courseId'] ?? '',
      title: data['title'] ?? '',
      type: data['type'] ?? 'text',
      order: data['order'] ?? 0,
      videoUrl: data['videoUrl'],
      videoDuration: data['videoDuration'],
      content: data['content'],
      quizQuestions: data['quizQuestions'] != null
          ? (data['quizQuestions'] as List).map((q) => QuizQuestion.fromMap(q)).toList()
          : null,
      passingScore: data['passingScore'],
      assignmentPrompt: data['assignmentPrompt'],
      maxScore: data['maxScore'],
      isFree: data['isFree'] ?? false,
      estimatedMinutes: data['estimatedMinutes'] ?? 0,
    );
  }
}

class QuizQuestion {
  final String id;
  final String question;
  final List<String> options;
  final int correctIndex;
  final String? explanation;

  QuizQuestion({required this.id, required this.question, required this.options, required this.correctIndex, this.explanation});

  factory QuizQuestion.fromMap(Map<String, dynamic> data) {
    return QuizQuestion(
      id: data['id'] ?? '',
      question: data['question'] ?? '',
      options: List<String>.from(data['options'] ?? []),
      correctIndex: data['correctIndex'] ?? 0,
      explanation: data['explanation'],
    );
  }

  Map<String, dynamic> toMap() => { 'id': id, 'question': question, 'options': options, 'correctIndex': correctIndex, 'explanation': explanation };
}

class SectionModel {
  final String id;
  final String courseId;
  final String title;
  final String? description;
  final int order;
  final int lessonCount;
  final int totalDuration;
  final List<LessonModel> lessons;

  SectionModel({
    required this.id,
    required this.courseId,
    required this.title,
    this.description,
    required this.order,
    this.lessonCount = 0,
    this.totalDuration = 0,
    this.lessons = const [],
  });

  factory SectionModel.fromFirestore(DocumentSnapshot doc, {List<LessonModel>? lessons}) {
    final data = doc.data() as Map<String, dynamic>;
    return SectionModel(
      id: doc.id,
      courseId: data['courseId'] ?? '',
      title: data['title'] ?? '',
      description: data['description'],
      order: data['order'] ?? 0,
      lessonCount: data['lessonCount'] ?? 0,
      totalDuration: data['totalDuration'] ?? 0,
      lessons: lessons ?? [],
    );
  }
}

class CourseModel {
  final String id;
  final String title;
  final String description;
  final String subject;
  final String level;
  final String? thumbnail;
  final String? promoVideoUrl;
  final double price;
  final String currency;
  final String creatorId;
  final String creatorName;
  final String status;
  final int sectionCount;
  final int lessonCount;
  final int totalDuration;
  final int enrolledCount;
  final double rating;
  final int reviewCount;
  final List<String> tags;
  final List<String> requirements;
  final List<String> whatYouLearn;
  final String? createdAt;
  final String? publishedAt;
  final List<SectionModel> sections;

  CourseModel({
    required this.id,
    required this.title,
    required this.description,
    required this.subject,
    required this.level,
    this.thumbnail,
    this.promoVideoUrl,
    required this.price,
    required this.currency,
    required this.creatorId,
    required this.creatorName,
    this.status = 'draft',
    this.sectionCount = 0,
    this.lessonCount = 0,
    this.totalDuration = 0,
    this.enrolledCount = 0,
    this.rating = 0,
    this.reviewCount = 0,
    this.tags = const [],
    this.requirements = const [],
    this.whatYouLearn = const [],
    this.createdAt,
    this.publishedAt,
    this.sections = const [],
  });

  bool get isPublished => status == 'published';
  bool get isDraft => status == 'draft';
  String get durationDisplay {
    if (totalDuration < 60) return '$totalDuration min';
    final hours = totalDuration ~/ 60;
    final mins = totalDuration % 60;
    return mins > 0 ? '${hours}h ${mins}m' : '${hours}h';
  }

  factory CourseModel.fromFirestore(DocumentSnapshot doc, {List<SectionModel>? sections}) {
    final data = doc.data() as Map<String, dynamic>;
    return CourseModel(
      id: doc.id,
      title: data['title'] ?? '',
      description: data['description'] ?? '',
      subject: data['subject'] ?? '',
      level: data['level'] ?? '',
      thumbnail: data['thumbnail'],
      promoVideoUrl: data['promoVideoUrl'],
      price: (data['price'] ?? 0).toDouble(),
      currency: data['currency'] ?? 'SAR',
      creatorId: data['creatorId'] ?? data['tutorId'] ?? '',
      creatorName: data['creatorName'] ?? data['tutorName'] ?? '',
      status: data['status'] ?? 'draft',
      sectionCount: data['sectionCount'] ?? 0,
      lessonCount: data['lessonCount'] ?? 0,
      totalDuration: data['totalDuration'] ?? 0,
      enrolledCount: data['enrolledCount'] ?? data['studentsCount'] ?? 0,
      rating: (data['rating'] ?? 0).toDouble(),
      reviewCount: data['reviewCount'] ?? 0,
      tags: List<String>.from(data['tags'] ?? []),
      requirements: List<String>.from(data['requirements'] ?? []),
      whatYouLearn: List<String>.from(data['whatYouLearn'] ?? []),
      createdAt: data['createdAt'],
      publishedAt: data['publishedAt'],
      sections: sections ?? [],
    );
  }
}

class EnrollmentModel {
  final String userId;
  final String courseId;
  final List<String> completedLessons;
  final String? currentLessonId;
  final int progress;
  final String enrolledAt;
  final String lastAccessedAt;
  final String? completedAt;

  EnrollmentModel({
    required this.userId,
    required this.courseId,
    this.completedLessons = const [],
    this.currentLessonId,
    this.progress = 0,
    required this.enrolledAt,
    required this.lastAccessedAt,
    this.completedAt,
  });

  bool get isCompleted => completedAt != null;
  bool isLessonCompleted(String lessonId) => completedLessons.contains(lessonId);

  factory EnrollmentModel.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return EnrollmentModel(
      userId: data['userId'] ?? '',
      courseId: data['courseId'] ?? '',
      completedLessons: List<String>.from(data['completedLessons'] ?? []),
      currentLessonId: data['currentLessonId'],
      progress: data['progress'] ?? 0,
      enrolledAt: data['enrolledAt'] ?? '',
      lastAccessedAt: data['lastAccessedAt'] ?? '',
      completedAt: data['completedAt'],
    );
  }
}