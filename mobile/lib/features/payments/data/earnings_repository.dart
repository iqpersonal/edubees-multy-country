import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:dio/dio.dart';
import '../models/earnings_model.dart';

class EarningsRepository {
  final String baseUrl = 'https://us-central1-talimi-fb960.cloudfunctions.net/api';
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;

  /// Get earnings summary for current tutor
  Future<EarningsSummary> getEarningsSummary() async {
    final user = _auth.currentUser;
    if (user == null) throw Exception('Not authenticated');

    try {
      final doc = await _firestore.collection('users').doc(user.uid).get();
      if (doc.exists) {
        final data = doc.data()!;
        final paymentDetails = data['paymentDetails'] ?? {};
        
        return EarningsSummary(
          totalEarnings: (paymentDetails['totalEarnings'] ?? 0).toDouble(),
          pendingBalance: (paymentDetails['pendingBalance'] ?? 0).toDouble(),
          paidOut: (paymentDetails['paidOut'] ?? 0).toDouble(),
          thisMonthEarnings: (paymentDetails['thisMonthEarnings'] ?? 0).toDouble(),
          commissionRate: (paymentDetails['commissionRate'] ?? 0.2).toDouble(),
          currency: paymentDetails['currency'] ?? 'SAR',
          lastPayoutDate: paymentDetails['lastPayoutDate'] != null
              ? (paymentDetails['lastPayoutDate'] as Timestamp).toDate()
              : null,
        );
      }
      throw Exception('Tutor profile not found');
    } catch (e) {
      throw Exception('Failed to load earnings: $e');
    }
  }

  /// Get transactions for current tutor (real-time)
  Stream<List<PaymentTransaction>> getTransactionsStream({int limit = 10}) {
    final user = _auth.currentUser;
    if (user == null) {
      return Stream.error(Exception('Not authenticated'));
    }

    return _firestore
        .collection('paymentTransactions')
        .where('tutorId', isEqualTo: user.uid)
        .orderBy('createdAt', descending: true)
        .limit(limit)
        .snapshots()
        .map((snapshot) {
      return snapshot.docs
          .map((doc) => PaymentTransaction.fromMap(doc.data(), doc.id))
          .toList();
    });
  }

  /// Get payout requests for current tutor (real-time)
  Stream<List<PayoutRequest>> getPayoutRequestsStream({int limit = 20}) {
    final user = _auth.currentUser;
    if (user == null) {
      return Stream.error(Exception('Not authenticated'));
    }

    return _firestore
        .collection('tutorPayouts')
        .where('tutorId', isEqualTo: user.uid)
        .orderBy('requestedAt', descending: true)
        .limit(limit)
        .snapshots()
        .map((snapshot) {
      return snapshot.docs
          .map((doc) => PayoutRequest.fromMap(doc.data(), doc.id))
          .toList();
    });
  }

  /// Request a payout
  Future<String> requestPayout({
    required double amount,
    required String currency,
  }) async {
    final user = _auth.currentUser;
    if (user == null) throw Exception('Not authenticated');

    final token = await user.getIdToken();

    try {
      final dio = Dio();
      final response = await dio.post(
        '$baseUrl/v1/payments/tutor/request-payout',
        data: {
          'amount': amount,
          'currency': currency,
        },
        options: Options(
          headers: {
            'Authorization': 'Bearer $token',
          },
        ),
      );

      if (response.statusCode == 201 || response.statusCode == 200) {
        final data = response.data;
        return data['payoutId'] ?? 'payout_created';
      } else {
        throw Exception('Failed to request payout');
      }
    } catch (e) {
      throw Exception('Failed to request payout: $e');
    }
  }

  /// Update bank details
  Future<void> updateBankDetails({
    required String iban,
    required String accountHolder,
    required String bankName,
    required String country,
  }) async {
    final user = _auth.currentUser;
    if (user == null) throw Exception('Not authenticated');

    final token = await user.getIdToken();

    try {
      final dio = Dio();
      final response = await dio.put(
        '$baseUrl/v1/payments/tutor/bank-details',
        data: {
          'iban': iban,
          'accountHolder': accountHolder,
          'bankName': bankName,
          'country': country,
        },
        options: Options(
          headers: {
            'Authorization': 'Bearer $token',
          },
        ),
      );

      if (response.statusCode != 200) {
        throw Exception('Failed to update bank details');
      }
    } catch (e) {
      throw Exception('Failed to update bank details: $e');
    }
  }

  /// Get bank details for current tutor
  Future<BankDetails?> getBankDetails() async {
    final user = _auth.currentUser;
    if (user == null) throw Exception('Not authenticated');

    try {
      final doc = await _firestore.collection('users').doc(user.uid).get();
      if (doc.exists) {
        final data = doc.data()!;
        final bankData = data['paymentDetails']?['bankAccount'];
        if (bankData != null) {
          return BankDetails.fromMap(bankData);
        }
      }
      return null;
    } catch (e) {
      throw Exception('Failed to load bank details: $e');
    }
  }

  /// Format currency amount
  String formatAmount(double amount, String currency) {
    return '${amount.toStringAsFixed(2)} $currency';
  }

  /// Get commission amount from gross
  double calculateCommission(double grossAmount, double commissionRate) {
    return grossAmount * commissionRate;
  }

  /// Get net amount after commission
  double calculateNetAmount(double grossAmount, double commissionRate) {
    return grossAmount * (1 - commissionRate);
  }
}
