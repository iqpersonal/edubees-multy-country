import 'dart:convert';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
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
      final response = await http.post(
        Uri.parse('$baseUrl/v1/payments/tutor/request-payout'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'amount': amount,
          'currency': currency,
        }),
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return data['payoutId'] ?? 'payout_created';
      } else {
        final error = jsonDecode(response.body);
        throw Exception(error['error'] ?? 'Failed to request payout');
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
      final response = await http.put(
        Uri.parse('$baseUrl/v1/payments/tutor/bank-details'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'iban': iban,
          'accountHolder': accountHolder,
          'bankName': bankName,
          'country': country,
        }),
      );

      if (response.statusCode != 200) {
        final error = jsonDecode(response.body);
        throw Exception(error['error'] ?? 'Failed to update bank details');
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
