import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

class BookingModel {
  final String id;
  final String studentId;
  final String tutorId;
  final String tutorName;
  final String? studentName;
  final String slot;
  final String? subject;
  final DateTime? startTime;
  final String status;
  final double price;
  final String currency;
  final DateTime createdAt;

  BookingModel({
    required this.id,
    required this.studentId,
    required this.tutorId,
    required this.tutorName,
    this.studentName,
    required this.slot,
    this.subject,
    this.startTime,
    required this.status,
    required this.price,
    required this.currency,
    required this.createdAt,
  });

  factory BookingModel.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return BookingModel(
      id: doc.id,
      studentId: data['studentId'] ?? '',
      tutorId: data['tutorId'] ?? '',
      tutorName: data['tutorName'] ?? '',
      studentName: data['studentName'],
      slot: data['slot'] ?? '',
      subject: data['subject'],
      startTime: _parseDate(data['startTime']),
      status: data['status'] ?? 'pending_payment',
      price: (data['price'] ?? 0).toDouble(),
      currency: data['currency'] ?? 'INR',
      createdAt: _parseDate(data['createdAt']) ?? DateTime.now(),
    );
  }

  static DateTime? _parseDate(dynamic value) {
    if (value is Timestamp) return value.toDate();
    if (value is String) return DateTime.tryParse(value);
    return null;
  }

  Map<String, dynamic> toMap() {
    return {
      'studentId': studentId,
      'tutorId': tutorId,
      'tutorName': tutorName,
      'studentName': studentName,
      'slot': slot,
      'subject': subject,
      'startTime': startTime?.toIso8601String(),
      'status': status,
      'price': price,
      'currency': currency,
      'createdAt': createdAt.toIso8601String(),
    };
  }

  bool get isPending => status == 'pending_payment';
  bool get isConfirmed => status == 'confirmed';
  bool get isCancelled => status == 'cancelled';

  Color get statusColor {
    switch (status) {
      case 'confirmed':
        return const Color(0xFF16A34A);
      case 'cancelled':
        return const Color(0xFFDC2626);
      case 'pending_payment':
        return const Color(0xFFF59E0B);
      default:
        return const Color(0xFFEAB308);
    }
  }

  String get statusLabel => status.replaceAll('_', ' ').toUpperCase();
}
