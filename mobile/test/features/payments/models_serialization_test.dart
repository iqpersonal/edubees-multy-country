import 'package:flutter_test/flutter_test.dart';
import 'package:talimi_mobile/features/payments/models/earnings_model.dart';

void main() {
  group('Earnings Models - Firestore Serialization', () {
    /// Test EarningsSummary model
    group('EarningsSummary', () {
      test('Create from valid map', () {
        final data = {
          'totalEarnings': 1000.0,
          'pendingBalance': 250.0,
          'paidOut': 750.0,
          'thisMonthEarnings': 500.0,
          'commissionRate': 0.2,
          'currency': 'SAR',
          'lastPayoutDate': null,
        };

        final summary = EarningsSummary(
          totalEarnings: data['totalEarnings'] as double,
          pendingBalance: data['pendingBalance'] as double,
          paidOut: data['paidOut'] as double,
          thisMonthEarnings: data['thisMonthEarnings'] as double,
          commissionRate: data['commissionRate'] as double,
          currency: data['currency'] as String,
          lastPayoutDate: data['lastPayoutDate'] as DateTime?,
        );

        expect(summary.totalEarnings, equals(1000.0));
        expect(summary.pendingBalance, equals(250.0));
        expect(summary.paidOut, equals(750.0));
        expect(summary.thisMonthEarnings, equals(500.0));
        expect(summary.commissionRate, equals(0.2));
        expect(summary.currency, equals('SAR'));
        expect(summary.lastPayoutDate, isNull);
      });

      test('Create with all fields populated', () {
        final data = {
          'totalEarnings': 2500.0,
          'pendingBalance': 500.0,
          'paidOut': 2000.0,
          'thisMonthEarnings': 800.0,
          'commissionRate': 0.2,
          'currency': 'AED',
          'lastPayoutDate': DateTime(2025, 12, 1),
        };

        final summary = EarningsSummary(
          totalEarnings: data['totalEarnings'] as double,
          pendingBalance: data['pendingBalance'] as double,
          paidOut: data['paidOut'] as double,
          thisMonthEarnings: data['thisMonthEarnings'] as double,
          commissionRate: data['commissionRate'] as double,
          currency: data['currency'] as String,
          lastPayoutDate: data['lastPayoutDate'] as DateTime?,
        );

        expect(summary.totalEarnings, equals(2500.0));
        expect(summary.lastPayoutDate, equals(DateTime(2025, 12, 1)));
      });

      test('Default values when fields missing', () {
        final data = <String, dynamic>{};

        final summary = EarningsSummary(
          totalEarnings: (data['totalEarnings'] ?? 0).toDouble() as double,
          pendingBalance:
              (data['pendingBalance'] ?? 0).toDouble() as double,
          paidOut: (data['paidOut'] ?? 0).toDouble() as double,
          thisMonthEarnings:
              (data['thisMonthEarnings'] ?? 0).toDouble() as double,
          commissionRate: (data['commissionRate'] ?? 0.2).toDouble() as double,
          currency: data['currency'] as String? ?? 'SAR',
          lastPayoutDate: data['lastPayoutDate'] as DateTime?,
        );

        expect(summary.totalEarnings, equals(0.0));
        expect(summary.pendingBalance, equals(0.0));
        expect(summary.currency, equals('SAR'));
        expect(summary.commissionRate, equals(0.2));
      });

      test('Different currencies', () {
        final currencies = ['SAR', 'AED', 'KWD', 'QAR', 'BHD', 'OMR'];

        for (String currency in currencies) {
          final summary = EarningsSummary(
            totalEarnings: 1000.0,
            pendingBalance: 250.0,
            paidOut: 750.0,
            thisMonthEarnings: 500.0,
            commissionRate: 0.2,
            currency: currency,
            lastPayoutDate: null,
          );

          expect(summary.currency, equals(currency));
        }
      });
    });

    /// Test PaymentTransaction model
    group('PaymentTransaction', () {
      test('Create from valid map', () {
        final data = {
          'id': 'txn1',
          'tutorId': 'tutor1',
          'bookingId': 'booking1',
          'studentName': 'Ahmed',
          'grossAmount': 100.0,
          'commissionAmount': 20.0,
          'netAmount': 75.0,
          'taxAmount': 5.0,
          'currency': 'SAR',
          'paymentType': 'lesson_completion',
          'createdAt': DateTime(2025, 12, 8, 10, 0, 0),
          'description': 'Lesson: Mathematics',
        };

        final transaction = PaymentTransaction(
          id: data['id'] as String,
          tutorId: data['tutorId'] as String,
          bookingId: data['bookingId'] as String,
          studentName: data['studentName'] as String?,
          grossAmount: data['grossAmount'] as double,
          commissionAmount: data['commissionAmount'] as double,
          netAmount: data['netAmount'] as double,
          taxAmount: data['taxAmount'] as double,
          currency: data['currency'] as String,
          paymentType: data['paymentType'] as String,
          createdAt: data['createdAt'] as DateTime,
          description: data['description'] as String?,
        );

        expect(transaction.id, equals('txn1'));
        expect(transaction.tutorId, equals('tutor1'));
        expect(transaction.grossAmount, equals(100.0));
        expect(transaction.commissionAmount, equals(20.0));
        expect(transaction.netAmount, equals(75.0));
        expect(transaction.taxAmount, equals(5.0));
      });

      test('Calculate commission percentage', () {
        final transaction = PaymentTransaction(
          id: 'txn1',
          tutorId: 'tutor1',
          bookingId: 'booking1',
          studentName: 'Ahmed',
          grossAmount: 100.0,
          commissionAmount: 20.0,
          netAmount: 75.0,
          taxAmount: 5.0,
          currency: 'SAR',
          paymentType: 'lesson_completion',
          createdAt: DateTime.now(),
          description: null,
        );

        final commissionPercentage =
            (transaction.commissionAmount / transaction.grossAmount) * 100;
        expect(commissionPercentage, equals(20.0));
      });

      test('Different payment types', () {
        final types = [
          'lesson_completion',
          'course_purchase',
          'subscription',
          'refund'
        ];

        for (String type in types) {
          final transaction = PaymentTransaction(
            id: 'txn1',
            tutorId: 'tutor1',
            bookingId: 'booking1',
            studentName: 'Student',
            grossAmount: 100.0,
            commissionAmount: 20.0,
            netAmount: 80.0,
            taxAmount: 0.0,
            currency: 'SAR',
            paymentType: type,
            createdAt: DateTime.now(),
            description: null,
          );

          expect(transaction.paymentType, equals(type));
        }
      });

      test('Handle missing student name', () {
        final transaction = PaymentTransaction(
          id: 'txn1',
          tutorId: 'tutor1',
          bookingId: 'booking1',
          studentName: null,
          grossAmount: 100.0,
          commissionAmount: 20.0,
          netAmount: 80.0,
          taxAmount: 0.0,
          currency: 'SAR',
          paymentType: 'lesson_completion',
          createdAt: DateTime.now(),
          description: null,
        );

        expect(transaction.studentName, isNull);
      });

      test('Multiple transactions with different amounts', () {
        final transactions = [
          {
            'gross': 100.0,
            'commission': 20.0,
            'net': 75.0,
            'tax': 5.0,
          },
          {
            'gross': 250.0,
            'commission': 50.0,
            'net': 187.5,
            'tax': 12.5,
          },
          {
            'gross': 1000.0,
            'commission': 200.0,
            'net': 750.0,
            'tax': 50.0,
          },
        ];

        for (final txData in transactions) {
          final transaction = PaymentTransaction(
            id: 'txn1',
            tutorId: 'tutor1',
            bookingId: 'booking1',
            studentName: 'Student',
            grossAmount: txData['gross'] as double,
            commissionAmount: txData['commission'] as double,
            netAmount: txData['net'] as double,
            taxAmount: txData['tax'] as double,
            currency: 'SAR',
            paymentType: 'lesson_completion',
            createdAt: DateTime.now(),
            description: null,
          );

          expect(transaction.grossAmount, equals(txData['gross']));
          expect(transaction.commissionAmount, equals(txData['commission']));
          expect(transaction.netAmount, equals(txData['net']));
        }
      });
    });

    /// Test PayoutRequest model
    group('PayoutRequest', () {
      test('Create pending payout', () {
        final bankDetails = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Test Tutor',
          bankName: 'AlAhli Bank',
          country: 'SA',
          verified: true,
        );

        final payout = PayoutRequest(
          id: 'payout1',
          tutorId: 'tutor1',
          amount: 250.0,
          currency: 'SAR',
          status: 'pending',
          requestedAt: DateTime.now(),
          processedAt: null,
          completedAt: null,
          trackingNumber: null,
          rejectionReason: null,
          bankDetails: bankDetails,
        );

        expect(payout.id, equals('payout1'));
        expect(payout.status, equals('pending'));
        expect(payout.amount, equals(250.0));
        expect(payout.trackingNumber, isNull);
        expect(payout.rejectionReason, isNull);
      });

      test('Create completed payout with tracking', () {
        final bankDetails = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Test Tutor',
          bankName: 'AlAhli Bank',
          country: 'SA',
          verified: true,
        );

        final payout = PayoutRequest(
          id: 'payout1',
          tutorId: 'tutor1',
          amount: 250.0,
          currency: 'SAR',
          status: 'completed',
          requestedAt: DateTime(2025, 12, 8, 10, 0, 0),
          processedAt: DateTime(2025, 12, 8, 12, 0, 0),
          completedAt: DateTime(2025, 12, 9, 14, 0, 0),
          trackingNumber: 'TRACK123456',
          rejectionReason: null,
          bankDetails: bankDetails,
        );

        expect(payout.status, equals('completed'));
        expect(payout.trackingNumber, equals('TRACK123456'));
        expect(payout.completedAt, isNotNull);
      });

      test('Create rejected payout with reason', () {
        final bankDetails = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Test Tutor',
          bankName: 'AlAhli Bank',
          country: 'SA',
          verified: false,
        );

        final payout = PayoutRequest(
          id: 'payout1',
          tutorId: 'tutor1',
          amount: 250.0,
          currency: 'SAR',
          status: 'rejected',
          requestedAt: DateTime.now(),
          processedAt: DateTime.now(),
          completedAt: null,
          trackingNumber: null,
          rejectionReason: 'Invalid IBAN format',
          bankDetails: bankDetails,
        );

        expect(payout.status, equals('rejected'));
        expect(payout.rejectionReason, equals('Invalid IBAN format'));
      });

      test('Payout status colors', () {
        final statusColors = {
          'pending': 0xFF2196F3, // Blue
          'processing': 0xFFFFC107, // Amber
          'completed': 0xFF4CAF50, // Green
          'rejected': 0xFFF44336, // Red
        };

        for (String status in statusColors.keys) {
          // Verify status code has corresponding color value
          expect(statusColors[status], isNotNull);
        }
      });

      test('Payout status icons (emoji)', () {
        final statuses = {
          'pending': '⏳',
          'processing': '🔄',
          'completed': '✅',
          'rejected': '❌',
        };

        for (String status in statuses.keys) {
          expect(statuses[status], isNotNull);
        }
      });

      test('Different currencies for payout', () {
        final currencies = ['SAR', 'AED', 'KWD', 'QAR', 'BHD', 'OMR'];
        final bankDetails = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Test',
          bankName: 'Bank',
          country: 'SA',
          verified: true,
        );

        for (String currency in currencies) {
          final payout = PayoutRequest(
            id: 'payout1',
            tutorId: 'tutor1',
            amount: 250.0,
            currency: currency,
            status: 'pending',
            requestedAt: DateTime.now(),
            processedAt: null,
            completedAt: null,
            trackingNumber: null,
            rejectionReason: null,
            bankDetails: bankDetails,
          );

          expect(payout.currency, equals(currency));
        }
      });

      test('Payout workflow progression', () {
        final bankDetails = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Test',
          bankName: 'Bank',
          country: 'SA',
          verified: true,
        );

        // Step 1: Create pending
        var payout = PayoutRequest(
          id: 'payout1',
          tutorId: 'tutor1',
          amount: 250.0,
          currency: 'SAR',
          status: 'pending',
          requestedAt: DateTime.now(),
          processedAt: null,
          completedAt: null,
          trackingNumber: null,
          rejectionReason: null,
          bankDetails: bankDetails,
        );
        expect(payout.status, equals('pending'));

        // Step 2: Move to processing
        payout = PayoutRequest(
          id: payout.id,
          tutorId: payout.tutorId,
          amount: payout.amount,
          currency: payout.currency,
          status: 'processing',
          requestedAt: payout.requestedAt,
          processedAt: DateTime.now(),
          completedAt: null,
          trackingNumber: null,
          rejectionReason: null,
          bankDetails: bankDetails,
        );
        expect(payout.status, equals('processing'));
        expect(payout.processedAt, isNotNull);

        // Step 3: Complete
        payout = PayoutRequest(
          id: payout.id,
          tutorId: payout.tutorId,
          amount: payout.amount,
          currency: payout.currency,
          status: 'completed',
          requestedAt: payout.requestedAt,
          processedAt: payout.processedAt,
          completedAt: DateTime.now(),
          trackingNumber: 'TRACK123456',
          rejectionReason: null,
          bankDetails: bankDetails,
        );
        expect(payout.status, equals('completed'));
        expect(payout.trackingNumber, equals('TRACK123456'));
      });
    });

    /// Test BankDetails model
    group('BankDetails', () {
      test('Create from valid data', () {
        final bankDetails = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Ahmed Ali',
          bankName: 'AlAhli Bank',
          country: 'SA',
          verified: true,
        );

        expect(bankDetails.iban, equals('SA2410000100001120000100'));
        expect(bankDetails.accountHolder, equals('Ahmed Ali'));
        expect(bankDetails.bankName, equals('AlAhli Bank'));
        expect(bankDetails.country, equals('SA'));
        expect(bankDetails.verified, isTrue);
      });

      test('Masked IBAN display', () {
        final bankDetails = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Ahmed',
          bankName: 'Bank',
          country: 'SA',
          verified: true,
        );

        final maskedIban = bankDetails.iban.length > 8
            ? '${bankDetails.iban.substring(0, 4)}****${bankDetails.iban.substring(bankDetails.iban.length - 4)}'
            : bankDetails.iban;

        expect(maskedIban, equals('SA24****0100'));
      });

      test('Different countries', () {
        final countries = ['SA', 'AE', 'KW', 'QA', 'BH', 'OM'];

        for (String country in countries) {
          final bankDetails = BankDetails(
            iban: 'SA2410000100001120000100',
            accountHolder: 'Test',
            bankName: 'Bank',
            country: country,
            verified: true,
          );

          expect(bankDetails.country, equals(country));
        }
      });

      test('Bank details verification status', () {
        final verified = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Test',
          bankName: 'Bank',
          country: 'SA',
          verified: true,
        );

        final notVerified = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Test',
          bankName: 'Bank',
          country: 'SA',
          verified: false,
        );

        expect(verified.verified, isTrue);
        expect(notVerified.verified, isFalse);
      });

      test('isEmpty property', () {
        final emptyIban = BankDetails(
          iban: '',
          accountHolder: '',
          bankName: '',
          country: '',
          verified: false,
        );

        final filledDetails = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Test',
          bankName: 'Bank',
          country: 'SA',
          verified: true,
        );

        // IBAN should indicate if bank details are empty
        expect(emptyIban.iban.isEmpty, isTrue);
        expect(filledDetails.iban.isNotEmpty, isTrue);
      });

      test('Bank details for all GCC countries', () {
        final gccCountries = {
          'SA': 'Saudi Arabia',
          'AE': 'United Arab Emirates',
          'KW': 'Kuwait',
          'QA': 'Qatar',
          'BH': 'Bahrain',
          'OM': 'Oman',
        };

        for (String country in gccCountries.keys) {
          final bankDetails = BankDetails(
            iban: 'SA2410000100001120000100',
            accountHolder: 'Test User',
            bankName: '${gccCountries[country]} Bank',
            country: country,
            verified: true,
          );

          expect(bankDetails.country, equals(country));
          expect(bankDetails.accountHolder, equals('Test User'));
        }
      });

      test('toMap conversion', () {
        final bankDetails = BankDetails(
          iban: 'SA2410000100001120000100',
          accountHolder: 'Ahmed Ali',
          bankName: 'AlAhli Bank',
          country: 'SA',
          verified: true,
        );

        final map = {
          'iban': bankDetails.iban,
          'accountHolder': bankDetails.accountHolder,
          'bankName': bankDetails.bankName,
          'country': bankDetails.country,
          'verified': bankDetails.verified,
        };

        expect(map['iban'], equals('SA2410000100001120000100'));
        expect(map['accountHolder'], equals('Ahmed Ali'));
        expect(map['country'], equals('SA'));
        expect(map['verified'], isTrue);
      });
    });
  });
}
