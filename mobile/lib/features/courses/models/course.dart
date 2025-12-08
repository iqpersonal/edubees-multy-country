class Course {
  final String id;
  final String title;
  final String titleAr;
  final String subject;
  final String level;
  final String curriculum;
  final double price;
  final String currency;
  final String tutorId;

  Course({
    required this.id,
    required this.title,
    required this.titleAr,
    required this.subject,
    required this.level,
    required this.curriculum,
    required this.price,
    required this.currency,
    required this.tutorId,
  });

  factory Course.fromMap(Map<String, dynamic> map, String id) {
    return Course(
      id: id,
      title: map['title'] ?? '',
      titleAr: map['titleAr'] ?? '',
      subject: map['subject'] ?? '',
      level: map['level'] ?? '',
      curriculum: map['curriculum'] ?? '',
      price: (map['price'] ?? 0).toDouble(),
      currency: map['currency'] ?? 'SAR',
      tutorId: map['tutorId'] ?? '',
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'title': title,
      'titleAr': titleAr,
      'subject': subject,
      'level': level,
      'curriculum': curriculum,
      'price': price,
      'currency': currency,
      'tutorId': tutorId,
    };
  }
}
