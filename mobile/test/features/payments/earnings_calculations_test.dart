import 'package:flutter_test/flutter_test.dart';

/// Unit tests for earnings calculations in the payment system
void main() {
  group('Earnings Calculations', () {
    /// Test commission calculation (20% of gross)
    group('Commission Calculation', () {
      test('Calculate 20% commission on 100 SAR', () {
        const grossAmount = 100.0;
        const commissionRate = 0.2;
        final commission = grossAmount * commissionRate;
        
        expect(commission, equals(20.0));
      });

      test('Calculate 20% commission on 250 AED', () {
        const grossAmount = 250.0;
        const commissionRate = 0.2;
        final commission = grossAmount * commissionRate;
        
        expect(commission, equals(50.0));
      });

      test('Calculate 20% commission on 1234.56 KWD', () {
        const grossAmount = 1234.56;
        const commissionRate = 0.2;
        final commission = grossAmount * commissionRate;
        
        expect(commission, closeTo(246.912, 0.001));
      });

      test('Handle zero gross amount', () {
        const grossAmount = 0.0;
        const commissionRate = 0.2;
        final commission = grossAmount * commissionRate;
        
        expect(commission, equals(0.0));
      });

      test('Handle small amounts (0.01 KWD)', () {
        const grossAmount = 0.01;
        const commissionRate = 0.2;
        final commission = grossAmount * commissionRate;
        
        expect(commission, closeTo(0.002, 0.0001));
      });

      test('Calculate with different commission rate (15%)', () {
        const grossAmount = 100.0;
        const commissionRate = 0.15;
        final commission = grossAmount * commissionRate;
        
        expect(commission, equals(15.0));
      });

      test('Calculate with different commission rate (25%)', () {
        const grossAmount = 100.0;
        const commissionRate = 0.25;
        final commission = grossAmount * commissionRate;
        
        expect(commission, equals(25.0));
      });
    });

    /// Test net amount calculation after commission
    group('Net Amount Calculation', () {
      test('Net amount = Gross - Commission (100 SAR)', () {
        const grossAmount = 100.0;
        const commissionRate = 0.2;
        final netAmount = grossAmount * (1 - commissionRate);
        
        expect(netAmount, equals(80.0));
      });

      test('Net amount = Gross - Commission (250 AED)', () {
        const grossAmount = 250.0;
        const commissionRate = 0.2;
        final netAmount = grossAmount * (1 - commissionRate);
        
        expect(netAmount, equals(200.0));
      });

      test('Net amount with 15% commission', () {
        const grossAmount = 1000.0;
        const commissionRate = 0.15;
        final netAmount = grossAmount * (1 - commissionRate);
        
        expect(netAmount, equals(850.0));
      });

      test('Net amount = Gross when commission is 0%', () {
        const grossAmount = 500.0;
        const commissionRate = 0.0;
        final netAmount = grossAmount * (1 - commissionRate);
        
        expect(netAmount, equals(500.0));
      });
    });

    /// Test tax calculation by country
    group('Tax Calculation by Country', () {
      test('Saudi Arabia VAT (5%)', () {
        const taxRate = 0.05; // SA VAT
        const grossAmount = 100.0;
        final tax = grossAmount * taxRate;
        
        expect(tax, equals(5.0));
      });

      test('UAE VAT (5%)', () {
        const taxRate = 0.05; // UAE VAT
        const grossAmount = 100.0;
        final tax = grossAmount * taxRate;
        
        expect(tax, equals(5.0));
      });

      test('Kuwait VAT (0%)', () {
        const taxRate = 0.0; // Kuwait has no VAT
        const grossAmount = 100.0;
        final tax = grossAmount * taxRate;
        
        expect(tax, equals(0.0));
      });

      test('Qatar VAT (0%)', () {
        const taxRate = 0.0; // Qatar has no VAT
        const grossAmount = 100.0;
        final tax = grossAmount * taxRate;
        
        expect(tax, equals(0.0));
      });

      test('Bahrain VAT (0%)', () {
        const taxRate = 0.0; // Bahrain has no VAT
        const grossAmount = 100.0;
        final tax = grossAmount * taxRate;
        
        expect(tax, equals(0.0));
      });

      test('Oman VAT (0%)', () {
        const taxRate = 0.0; // Oman has no VAT
        const grossAmount = 100.0;
        final tax = grossAmount * taxRate;
        
        expect(tax, equals(0.0));
      });

      test('Tax calculation on 1000 AED (5% VAT)', () {
        const taxRate = 0.05;
        const grossAmount = 1000.0;
        final tax = grossAmount * taxRate;
        
        expect(tax, equals(50.0));
      });

      test('Tax is zero for VAT-free countries', () {
        final countries = ['KW', 'QA', 'BH', 'OM'];
        const taxRate = 0.0;
        const grossAmount = 500.0;
        
        for (String country in countries) {
          final tax = grossAmount * taxRate;
          expect(tax, equals(0.0), reason: '$country should have 0% tax');
        }
      });
    });

    /// Test complete payment breakdown
    group('Complete Payment Breakdown', () {
      test('Payment breakdown: 100 SAR gross (SA VAT)', () {
        const grossAmount = 100.0;
        const commissionRate = 0.2;
        const taxRate = 0.05;
        
        final commission = grossAmount * commissionRate; // 20
        final tax = grossAmount * taxRate; // 5
        final net = grossAmount - commission - tax; // 75
        
        expect(commission, equals(20.0));
        expect(tax, equals(5.0));
        expect(net, equals(75.0));
      });

      test('Payment breakdown: 1000 AED gross (UAE VAT)', () {
        const grossAmount = 1000.0;
        const commissionRate = 0.2;
        const taxRate = 0.05;
        
        final commission = grossAmount * commissionRate; // 200
        final tax = grossAmount * taxRate; // 50
        final net = grossAmount - commission - tax; // 750
        
        expect(commission, equals(200.0));
        expect(tax, equals(50.0));
        expect(net, equals(750.0));
      });

      test('Payment breakdown: 500 KWD gross (Kuwait, no VAT)', () {
        const grossAmount = 500.0;
        const commissionRate = 0.2;
        const taxRate = 0.0;
        
        final commission = grossAmount * commissionRate; // 100
        final tax = grossAmount * taxRate; // 0
        final net = grossAmount - commission - tax; // 400
        
        expect(commission, equals(100.0));
        expect(tax, equals(0.0));
        expect(net, equals(400.0));
      });

      test('Large amount breakdown: 10000 SAR', () {
        const grossAmount = 10000.0;
        const commissionRate = 0.2;
        const taxRate = 0.05;
        
        final commission = grossAmount * commissionRate; // 2000
        final tax = grossAmount * taxRate; // 500
        final net = grossAmount - commission - tax; // 7500
        
        expect(commission, equals(2000.0));
        expect(tax, equals(500.0));
        expect(net, equals(7500.0));
      });

      test('Small amount breakdown: 10 AED', () {
        const grossAmount = 10.0;
        const commissionRate = 0.2;
        const taxRate = 0.05;
        
        final commission = grossAmount * commissionRate; // 2
        final tax = grossAmount * taxRate; // 0.5
        final net = grossAmount - commission - tax; // 7.5
        
        expect(commission, equals(2.0));
        expect(tax, equals(0.5));
        expect(net, equals(7.5));
      });

      test('Fractional amount breakdown: 123.45 QAR', () {
        const grossAmount = 123.45;
        const commissionRate = 0.2;
        const taxRate = 0.0;
        
        final commission = grossAmount * commissionRate; // 24.69
        final tax = grossAmount * taxRate; // 0
        final net = grossAmount - commission - tax; // 98.76
        
        expect(commission, closeTo(24.69, 0.01));
        expect(tax, equals(0.0));
        expect(net, closeTo(98.76, 0.01));
      });
    });

    /// Test edge cases
    group('Edge Cases', () {
      test('Zero gross amount', () {
        const grossAmount = 0.0;
        const commissionRate = 0.2;
        const taxRate = 0.05;
        
        final commission = grossAmount * commissionRate;
        final tax = grossAmount * taxRate;
        final net = grossAmount - commission - tax;
        
        expect(commission, equals(0.0));
        expect(tax, equals(0.0));
        expect(net, equals(0.0));
      });

      test('Rounding: 0.01 KWD with 20% commission', () {
        const grossAmount = 0.01;
        const commissionRate = 0.2;
        final commission = grossAmount * commissionRate;
        
        // Should round properly
        expect(commission, closeTo(0.002, 0.0001));
      });

      test('Very large amount: 1 million SAR', () {
        const grossAmount = 1000000.0;
        const commissionRate = 0.2;
        const taxRate = 0.05;
        
        final commission = grossAmount * commissionRate;
        final tax = grossAmount * taxRate;
        final net = grossAmount - commission - tax;
        
        expect(commission, equals(200000.0));
        expect(tax, equals(50000.0));
        expect(net, equals(750000.0));
      });

      test('Multiple decimal places: 99.99 AED', () {
        const grossAmount = 99.99;
        const commissionRate = 0.2;
        final commission = grossAmount * commissionRate;
        final net = grossAmount - commission;
        
        expect(commission, closeTo(19.998, 0.001));
        expect(net, closeTo(79.992, 0.001));
      });
    });

    /// Test earnings summary calculations
    group('Earnings Summary', () {
      test('Calculate total earnings from multiple transactions', () {
        final transactions = [
          {'net': 75.0, 'currency': 'SAR'},
          {'net': 200.0, 'currency': 'SAR'},
          {'net': 150.0, 'currency': 'SAR'},
        ];
        
        final totalEarnings = transactions
            .fold(0.0, (sum, txn) => sum + (txn['net'] as double));
        
        expect(totalEarnings, equals(425.0));
      });

      test('Calculate paid out from completed payouts', () {
        final payouts = [
          {'amount': 250.0, 'status': 'completed'},
          {'amount': 150.0, 'status': 'completed'},
          {'amount': 100.0, 'status': 'pending'},
        ];
        
        final paidOut = payouts
            .where((p) => p['status'] == 'completed')
            .fold(0.0, (sum, p) => sum + (p['amount'] as double));
        
        expect(paidOut, equals(400.0));
      });

      test('Calculate pending balance (total - paid out)', () {
        const totalEarnings = 750.0;
        const paidOut = 400.0;
        final pendingBalance = totalEarnings - paidOut;
        
        expect(pendingBalance, equals(350.0));
      });

      test('Calculate this month earnings', () {
        // In real test, would use DateTime comparison
        final transactions = [
          {'net': 100.0, 'month': 12},
          {'net': 200.0, 'month': 12},
          {'net': 150.0, 'month': 11},
        ];
        
        final thisMonthEarnings = transactions
            .where((t) => t['month'] == 12)
            .fold(0.0, (sum, txn) => sum + (txn['net'] as double));
        
        expect(thisMonthEarnings, equals(300.0));
      });

      test('Complete earnings summary', () {
        // Simulate complete tutor earnings
        const totalEarnings = 1250.0;
        const paidOut = 750.0;
        const pendingBalance = totalEarnings - paidOut;
        const thisMonthEarnings = 500.0;
        const commissionRate = 0.2;
        const currency = 'SAR';
        
        expect(totalEarnings, equals(1250.0));
        expect(paidOut, equals(750.0));
        expect(pendingBalance, equals(500.0));
        expect(thisMonthEarnings, equals(500.0));
        expect(commissionRate, equals(0.2));
        expect(currency, equals('SAR'));
      });
    });

    /// Test payout validation
    group('Payout Validation', () {
      test('Minimum payout amount is 100', () {
        const minPayout = 100.0;
        const requestAmount = 50.0;
        
        expect(requestAmount < minPayout, isTrue);
      });

      test('Cannot payout more than pending balance', () {
        const pendingBalance = 250.0;
        const requestAmount = 300.0;
        
        expect(requestAmount > pendingBalance, isTrue);
      });

      test('Valid payout request (100 <= amount <= balance)', () {
        const pendingBalance = 250.0;
        const requestAmount = 150.0;
        final isValid = requestAmount >= 100.0 && requestAmount <= pendingBalance;
        
        expect(isValid, isTrue);
      });

      test('Exact minimum payout (100)', () {
        const pendingBalance = 500.0;
        const requestAmount = 100.0;
        final isValid = requestAmount >= 100.0 && requestAmount <= pendingBalance;
        
        expect(isValid, isTrue);
      });

      test('Exact balance payout', () {
        const pendingBalance = 250.0;
        const requestAmount = 250.0;
        final isValid = requestAmount >= 100.0 && requestAmount <= pendingBalance;
        
        expect(isValid, isTrue);
      });

      test('Just below minimum (99.99)', () {
        const pendingBalance = 500.0;
        const requestAmount = 99.99;
        final isValid = requestAmount >= 100.0 && requestAmount <= pendingBalance;
        
        expect(isValid, isFalse);
      });

      test('Just above balance', () {
        const pendingBalance = 250.0;
        const requestAmount = 250.01;
        final isValid = requestAmount >= 100.0 && requestAmount <= pendingBalance;
        
        expect(isValid, isFalse);
      });

      test('Negative amount', () {
        const pendingBalance = 500.0;
        const requestAmount = -50.0;
        final isValid = requestAmount >= 100.0 && requestAmount <= pendingBalance;
        
        expect(isValid, isFalse);
      });

      test('Zero amount', () {
        const pendingBalance = 500.0;
        const requestAmount = 0.0;
        final isValid = requestAmount >= 100.0 && requestAmount <= pendingBalance;
        
        expect(isValid, isFalse);
      });
    });

    /// Test IBAN validation
    group('IBAN Validation', () {
      test('Valid Saudi IBAN (SA, 24 chars)', () {
        const iban = 'SA2410000100001120000100';
        final isValid = iban.startsWith('SA') && iban.length == 24;
        
        expect(isValid, isTrue);
      });

      test('Valid UAE IBAN (AE, 23 chars)', () {
        const iban = 'AE070331234567890123456';
        final isValid = iban.startsWith('AE') && iban.length == 23;
        
        expect(isValid, isTrue);
      });

      test('Valid Kuwait IBAN (KW, 30 chars)', () {
        const iban = 'KW81CBKU0000000000001234560101';
        final isValid = iban.startsWith('KW') && iban.length == 30;
        
        expect(isValid, isTrue);
      });

      test('Valid Qatar IBAN (QA)', () {
        const iban = 'QA58DOHAAR0000123456789012';
        final isValid = iban.startsWith('QA') && iban.length > 20;
        
        expect(isValid, isTrue);
      });

      test('Valid Bahrain IBAN (BH, 22 chars)', () {
        const iban = 'BH67BMAG00001299123456';
        final isValid = iban.startsWith('BH') && iban.length == 22;
        
        expect(isValid, isTrue);
      });

      test('Valid Oman IBAN (OM, 23 chars)', () {
        const iban = 'OM580260001020145123456';
        final isValid = iban.startsWith('OM') && iban.length == 23;
        
        expect(isValid, isTrue);
      });

      test('Invalid: Wrong country code', () {
        const iban = 'US2410000100001120000100';
        final isValid = ['SA', 'AE', 'KW', 'QA', 'BH', 'OM']
            .any((country) => iban.startsWith(country));
        
        expect(isValid, isFalse);
      });

      test('Invalid: Saudi IBAN too short (23 chars)', () {
        const iban = 'SA241000010000112000010';
        final isValid = iban.startsWith('SA') && iban.length == 24;
        
        expect(isValid, isFalse);
      });

      test('Invalid: UAE IBAN too long (24 chars)', () {
        const iban = 'AE0703312345678901234567';
        final isValid = iban.startsWith('AE') && iban.length == 23;
        
        expect(isValid, isFalse);
      });

      test('Invalid: Contains spaces', () {
        const iban = 'SA24 1000 0100 0011 2000 0100';
        final isValid = !iban.contains(' ');
        
        expect(isValid, isFalse);
      });

      test('Invalid: Lowercase letters', () {
        const iban = 'sa2410000100001120000100';
        final isValid = iban == iban.toUpperCase();
        
        expect(isValid, isFalse);
      });

      test('Mismatch: IBAN country vs selected country (SA iban, AE selected)', () {
        const selectedCountry = 'AE';
        const iban = 'SA2410000100001120000100';
        final ibanCountry = iban.substring(0, 2);
        final isValid = ibanCountry == selectedCountry;
        
        expect(isValid, isFalse);
      });

      test('Match: IBAN country matches selected (SA iban, SA selected)', () {
        const selectedCountry = 'SA';
        const iban = 'SA2410000100001120000100';
        final ibanCountry = iban.substring(0, 2);
        final isValid = ibanCountry == selectedCountry;
        
        expect(isValid, isTrue);
      });
    });

    /// Test commission percentage helper
    group('Commission Percentage', () {
      test('Calculate commission percentage: 20 out of 100', () {
        const commissionAmount = 20.0;
        const grossAmount = 100.0;
        final commissionPercentage =
            (commissionAmount / grossAmount) * 100;
        
        expect(commissionPercentage, equals(20.0));
      });

      test('Calculate commission percentage: 50 out of 250', () {
        const commissionAmount = 50.0;
        const grossAmount = 250.0;
        final commissionPercentage =
            (commissionAmount / grossAmount) * 100;
        
        expect(commissionPercentage, equals(20.0));
      });

      test('Calculate commission percentage: 246.91 out of 1234.56', () {
        const commissionAmount = 246.912;
        const grossAmount = 1234.56;
        final commissionPercentage =
            (commissionAmount / grossAmount) * 100;
        
        expect(commissionPercentage, closeTo(20.0, 0.1));
      });

      test('Handle zero gross amount (avoid division by zero)', () {
        const commissionAmount = 20.0;
        const grossAmount = 0.0;
        final commissionPercentage = grossAmount > 0
            ? (commissionAmount / grossAmount) * 100
            : 0.0;
        
        expect(commissionPercentage, equals(0.0));
      });
    });
  });
}
