import 'package:cloud_firestore/cloud_firestore.dart';

class EarningsSummary {
  final double totalEarnings;
  final double pendingBalance;
  final double paidOut;
  final double thisMonthEarnings;
  final double commissionRate;
  final String currency;
  final DateTime? lastPayoutDate;

  EarningsSummary({
    required this.totalEarnings,
    required this.pendingBalance,
    required this.paidOut,
    required this.thisMonthEarnings,
    required this.commissionRate,
    required this.currency,
    this.lastPayoutDate,
  });

  factory EarningsSummary.fromMap(Map<String, dynamic> map) {
    return EarningsSummary(
      totalEarnings: (map['totalEarnings'] ?? 0).toDouble(),
      pendingBalance: (map['pendingBalance'] ?? 0).toDouble(),
      paidOut: (map['paidOut'] ?? 0).toDouble(),
      thisMonthEarnings: (map['thisMonthEarnings'] ?? 0).toDouble(),
      commissionRate: (map['commissionRate'] ?? 0.2).toDouble(),
      currency: map['currency'] ?? 'SAR',
      lastPayoutDate: map['lastPayoutDate'] != null
          ? (map['lastPayoutDate'] as Timestamp).toDate()
          : null,
    );
  }
}

class PaymentTransaction {
  final String id;
  final String tutorId;
  final String? bookingId;
  final String? studentName;
  final double grossAmount;
  final double commissionAmount;
  final double netAmount;
  final double taxAmount;
  final String currency;
  final String paymentType; // lesson, refund
  final DateTime createdAt;
  final String? description;

  PaymentTransaction({
    required this.id,
    required this.tutorId,
    this.bookingId,
    this.studentName,
    required this.grossAmount,
    required this.commissionAmount,
    required this.netAmount,
    required this.taxAmount,
    required this.currency,
    required this.paymentType,
    required this.createdAt,
    this.description,
  });

  factory PaymentTransaction.fromMap(Map<String, dynamic> map, String id) {
    return PaymentTransaction(
      id: id,
      tutorId: map['tutorId'] ?? '',
      bookingId: map['bookingId'],
      studentName: map['studentName'],
      grossAmount: (map['grossAmount'] ?? 0).toDouble(),
      commissionAmount: (map['commissionAmount'] ?? 0).toDouble(),
      netAmount: (map['netAmount'] ?? 0).toDouble(),
      taxAmount: (map['taxAmount'] ?? 0).toDouble(),
      currency: map['currency'] ?? 'SAR',
      paymentType: map['paymentType'] ?? 'lesson',
      createdAt: map['createdAt'] != null
          ? (map['createdAt'] as Timestamp).toDate()
          : DateTime.now(),
      description: map['description'],
    );
  }

  // Helper to show commission breakdown percentage
  double get commissionPercentage {
    if (grossAmount == 0) return 0;
    return (commissionAmount / grossAmount) * 100;
  }
}

class PayoutRequest {
  final String id;
  final String tutorId;
  final double amount;
  final String currency;
  final String status; // pending, processing, completed, rejected, failed
  final DateTime requestedAt;
  final DateTime? processedAt;
  final DateTime? completedAt;
  final String? trackingNumber;
  final String? rejectionReason;
  final BankDetails bankDetails;

  PayoutRequest({
    required this.id,
    required this.tutorId,
    required this.amount,
    required this.currency,
    required this.status,
    required this.requestedAt,
    this.processedAt,
    this.completedAt,
    this.trackingNumber,
    this.rejectionReason,
    required this.bankDetails,
  });

  factory PayoutRequest.fromMap(Map<String, dynamic> map, String id) {
    return PayoutRequest(
      id: id,
      tutorId: map['tutorId'] ?? '',
      amount: (map['amount'] ?? 0).toDouble(),
      currency: map['currency'] ?? 'SAR',
      status: map['status'] ?? 'pending',
      requestedAt: map['requestedAt'] != null
          ? (map['requestedAt'] as Timestamp).toDate()
          : DateTime.now(),
      processedAt: map['processedAt'] != null
          ? (map['processedAt'] as Timestamp).toDate()
          : null,
      completedAt: map['completedAt'] != null
          ? (map['completedAt'] as Timestamp).toDate()
          : null,
      trackingNumber: map['trackingNumber'],
      rejectionReason: map['rejectionReason'],
      bankDetails: BankDetails.fromMap(map['bankDetails'] ?? {}),
    );
  }

  // Helper to show status color
  int get statusColor {
    switch (status) {
      case 'pending':
        return 0xFFFCD34D; // yellow
      case 'processing':
        return 0xFF3B82F6; // blue
      case 'completed':
        return 0xFF10B981; // green
      case 'rejected':
      case 'failed':
        return 0xFFEF4444; // red
      default:
        return 0xFF6B7280; // gray
    }
  }

  // Helper to show status icon
  String get statusIcon {
    switch (status) {
      case 'pending':
        return '⏳'; // hourglass
      case 'processing':
        return '🔄'; // processing
      case 'completed':
        return '✅'; // checkmark
      case 'rejected':
      case 'failed':
        return '❌'; // cross
      default:
        return '❓';
    }
  }
}

class BankDetails {
  final String iban;
  final String accountHolder;
  final String bankName;
  final String country;
  final bool verified;

  BankDetails({
    required this.iban,
    required this.accountHolder,
    required this.bankName,
    required this.country,
    this.verified = false,
  });

  factory BankDetails.fromMap(Map<String, dynamic> map) {
    return BankDetails(
      iban: map['iban'] ?? '',
      accountHolder: map['accountHolder'] ?? '',
      bankName: map['bankName'] ?? '',
      country: map['country'] ?? '',
      verified: map['verified'] ?? false,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'iban': iban,
      'accountHolder': accountHolder,
      'bankName': bankName,
      'country': country,
      'verified': verified,
    };
  }

  // Mask IBAN for display
  String get maskedIban {
    if (iban.length > 8) {
      return '${iban.substring(0, 4)}****${iban.substring(iban.length - 4)}';
    }
    return iban;
  }

  bool get isEmpty => iban.isEmpty && accountHolder.isEmpty;
}
