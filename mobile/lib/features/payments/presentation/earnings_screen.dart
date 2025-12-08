import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:talimi_mobile/core/theme/app_theme.dart';
import 'package:talimi_mobile/l10n/app_localizations.dart';
import '../models/earnings_model.dart';
import '../data/earnings_repository.dart';

class EarningsScreen extends ConsumerStatefulWidget {
  const EarningsScreen({super.key});

  @override
  ConsumerState<EarningsScreen> createState() => _EarningsScreenState();
}

class _EarningsScreenState extends ConsumerState<EarningsScreen>
    with TickerProviderStateMixin {
  late TabController _tabController;
  final _repository = EarningsRepository();
  EarningsSummary? _summary;
  BankDetails? _bankDetails;
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
    _loadInitialData();
  }

  Future<void> _loadInitialData() async {
    try {
      final summary = await _repository.getEarningsSummary();
      final bankDetails = await _repository.getBankDetails();
      
      if (mounted) {
        setState(() {
          _summary = summary;
          _bankDetails = bankDetails;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error loading earnings: $e')),
        );
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Earnings')),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Text('Please login to view earnings'),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => context.push('/login'),
                child: const Text('Go to Login'),
              ),
            ],
          ),
        ),
      );
    }

    if (_isLoading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Earnings')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    final l10n = AppLocalizations.of(context)!;
    final summary = _summary;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Earnings'),
        elevation: 0,
        backgroundColor: AppTheme.primaryColor,
        foregroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Earnings Overview Cards
            if (summary != null) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      AppTheme.primaryColor,
                      AppTheme.primaryColor.withOpacity(0.7),
                    ],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                ),
                child: Column(
                  children: [
                    // Total Earnings Card
                    _buildEarningsCard(
                      title: 'Total Earnings',
                      amount: summary.totalEarnings,
                      currency: summary.currency,
                      color: Colors.green,
                      icon: Icons.trending_up,
                    ),
                    const SizedBox(height: 12),
                    // Pending Balance Card
                    _buildEarningsCard(
                      title: 'Pending Balance',
                      amount: summary.pendingBalance,
                      currency: summary.currency,
                      color: Colors.blue,
                      icon: Icons.wallet,
                      hasAction: true,
                      onAction: () => _showRequestPayoutModal(context, summary),
                      actionLabel: 'Request Payout',
                    ),
                    const SizedBox(height: 12),
                    // Already Paid Card
                    _buildEarningsCard(
                      title: 'Already Paid Out',
                      amount: summary.paidOut,
                      currency: summary.currency,
                      color: Colors.purple,
                      icon: Icons.check_circle,
                    ),
                    const SizedBox(height: 12),
                    // This Month Card
                    _buildEarningsCard(
                      title: 'This Month',
                      amount: summary.thisMonthEarnings,
                      currency: summary.currency,
                      color: Colors.orange,
                      icon: Icons.calendar_today,
                    ),
                  ],
                ),
              ),
            ],

            // Tabs
            Container(
              color: Colors.white,
              child: TabBar(
                controller: _tabController,
                tabs: const [
                  Tab(text: 'Overview', icon: Icon(Icons.dashboard)),
                  Tab(text: 'Transactions', icon: Icon(Icons.history)),
                  Tab(text: 'Payouts', icon: Icon(Icons.send)),
                  Tab(text: 'Bank Account', icon: Icon(Icons.account_balance)),
                ],
                labelColor: AppTheme.primaryColor,
                unselectedLabelColor: Colors.grey,
                indicatorColor: AppTheme.primaryColor,
              ),
            ),

            // Tab Views
            SizedBox(
              height: 600,
              child: TabBarView(
                controller: _tabController,
                children: [
                  // Overview Tab
                  _buildOverviewTab(summary),
                  
                  // Transactions Tab
                  _buildTransactionsTab(),
                  
                  // Payouts Tab
                  _buildPayoutsTab(),
                  
                  // Bank Account Tab
                  _buildBankAccountTab(),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEarningsCard({
    required String title,
    required double amount,
    required String currency,
    required Color color,
    required IconData icon,
    bool hasAction = false,
    VoidCallback? onAction,
    String? actionLabel,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.1),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: color.withOpacity(0.2),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, color: color, size: 28),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 13,
                    color: Colors.grey,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '${amount.toStringAsFixed(2)} $currency',
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                ),
              ],
            ),
          ),
          if (hasAction)
            ElevatedButton(
              onPressed: onAction,
              style: ElevatedButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                backgroundColor: color,
              ),
              child: Text(
                actionLabel ?? 'Action',
                style: const TextStyle(fontSize: 11),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildOverviewTab(EarningsSummary? summary) {
    if (summary == null) {
      return const Center(child: Text('No earnings data'));
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Commission Breakdown',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              border: Border.all(color: Colors.grey[300]!),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Column(
              children: [
                _buildBreakdownRow('Commission Rate', '${(summary.commissionRate * 100).toStringAsFixed(0)}%'),
                const Divider(),
                _buildBreakdownRow(
                  'Gross Amount (Example)',
                  '${(100 * 100).toStringAsFixed(0)} ${summary.currency}',
                ),
                const Divider(),
                _buildBreakdownRow(
                  'Platform Fee (20%)',
                  '${(100 * summary.commissionRate).toStringAsFixed(0)} ${summary.currency}',
                  isHighlight: true,
                  color: Colors.red,
                ),
                const Divider(),
                _buildBreakdownRow(
                  'You Receive',
                  '${(100 * (1 - summary.commissionRate)).toStringAsFixed(0)} ${summary.currency}',
                  isHighlight: true,
                  color: Colors.green,
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          const Text(
            'Payout Information',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.blue[50],
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.blue[200]!),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  '💡 How Payouts Work',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  '1. You teach lessons and earn money\n'
                  '2. We deduct 20% platform fee\n'
                  '3. Remaining amount goes to your pending balance\n'
                  '4. Once you have ≥100 SAR, request a payout\n'
                  '5. We verify and transfer to your bank\n'
                  '6. You receive tracking number via email',
                  style: TextStyle(fontSize: 12, height: 1.5),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTransactionsTab() {
    return StreamBuilder<List<PaymentTransaction>>(
      stream: _repository.getTransactionsStream(limit: 20),
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }

        if (snapshot.hasError) {
          return Center(child: Text('Error: ${snapshot.error}'));
        }

        final transactions = snapshot.data ?? [];

        if (transactions.isEmpty) {
          return const Center(
            child: Padding(
              padding: EdgeInsets.all(32),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.history, size: 48, color: Colors.grey),
                  SizedBox(height: 16),
                  Text('No transactions yet'),
                ],
              ),
            ),
          );
        }

        return ListView.separated(
          padding: const EdgeInsets.all(12),
          itemCount: transactions.length,
          separatorBuilder: (_, __) => const Divider(),
          itemBuilder: (context, index) {
            final tx = transactions[index];
            return _buildTransactionItem(tx);
          },
        );
      },
    );
  }

  Widget _buildTransactionItem(PaymentTransaction tx) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        border: Border.all(color: Colors.grey[300]!),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      tx.studentName ?? 'Student',
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      DateFormat('MMM dd, yyyy').format(tx.createdAt),
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey[600],
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                '+${tx.netAmount.toStringAsFixed(2)} ${tx.currency}',
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.bold,
                  color: Colors.green,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          // Commission Breakdown
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: Colors.grey[100],
              borderRadius: BorderRadius.circular(6),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Gross: ${tx.grossAmount.toStringAsFixed(2)} ${tx.currency}',
                      style: const TextStyle(fontSize: 11),
                    ),
                    Text(
                      'Commission: -${tx.commissionAmount.toStringAsFixed(2)} ${tx.currency} (${tx.commissionPercentage.toStringAsFixed(0)}%)',
                      style: const TextStyle(
                        fontSize: 11,
                        color: Colors.red,
                      ),
                    ),
                  ],
                ),
                if (tx.taxAmount > 0)
                  Text(
                    'Tax: -${tx.taxAmount.toStringAsFixed(2)}',
                    style: const TextStyle(
                      fontSize: 11,
                      color: Colors.orange,
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPayoutsTab() {
    return StreamBuilder<List<PayoutRequest>>(
      stream: _repository.getPayoutRequestsStream(limit: 20),
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }

        if (snapshot.hasError) {
          return Center(child: Text('Error: ${snapshot.error}'));
        }

        final payouts = snapshot.data ?? [];

        if (payouts.isEmpty) {
          return const Center(
            child: Padding(
              padding: EdgeInsets.all(32),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.send, size: 48, color: Colors.grey),
                  SizedBox(height: 16),
                  Text('No payout requests yet'),
                ],
              ),
            ),
          );
        }

        return ListView.separated(
          padding: const EdgeInsets.all(12),
          itemCount: payouts.length,
          separatorBuilder: (_, __) => const Divider(),
          itemBuilder: (context, index) {
            final payout = payouts[index];
            return _buildPayoutItem(payout);
          },
        );
      },
    );
  }

  Widget _buildPayoutItem(PayoutRequest payout) {
    final statusColor = Color(payout.statusColor);
    
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        border: Border.all(color: statusColor.withOpacity(0.3)),
        borderRadius: BorderRadius.circular(8),
        color: statusColor.withOpacity(0.05),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${payout.amount.toStringAsFixed(2)} ${payout.currency}',
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      DateFormat('MMM dd, yyyy').format(payout.requestedAt),
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey[600],
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: statusColor.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  '${payout.statusIcon} ${payout.status}',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: statusColor,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          // Bank details
          if (!payout.bankDetails.isEmpty)
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.grey[100],
                borderRadius: BorderRadius.circular(6),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'IBAN: ${payout.bankDetails.maskedIban}',
                    style: const TextStyle(fontSize: 11),
                  ),
                  Text(
                    'Account: ${payout.bankDetails.accountHolder}',
                    style: const TextStyle(fontSize: 11),
                  ),
                  if (payout.trackingNumber != null)
                    Text(
                      'Tracking: ${payout.trackingNumber}',
                      style: const TextStyle(
                        fontSize: 11,
                        color: Colors.blue,
                      ),
                    ),
                  if (payout.rejectionReason != null)
                    Text(
                      'Reason: ${payout.rejectionReason}',
                      style: const TextStyle(
                        fontSize: 11,
                        color: Colors.red,
                      ),
                    ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildBankAccountTab() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (_bankDetails == null || _bankDetails!.isEmpty) ...[
            const Icon(Icons.account_balance, size: 48, color: Colors.grey),
            const SizedBox(height: 16),
            const Text(
              'No bank account linked',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Add your bank account details to receive payouts',
              style: TextStyle(fontSize: 13, color: Colors.grey),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () => _showBankDetailsModal(context),
                icon: const Icon(Icons.add),
                label: const Text('Add Bank Account'),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                ),
              ),
            ),
          ] else ...[
            const Text(
              'Linked Bank Account',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                border: Border.all(color: Colors.grey[300]!),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _buildDetailRow('IBAN', _bankDetails!.maskedIban),
                  const SizedBox(height: 12),
                  _buildDetailRow('Account Holder', _bankDetails!.accountHolder),
                  const SizedBox(height: 12),
                  _buildDetailRow('Bank Name', _bankDetails!.bankName),
                  const SizedBox(height: 12),
                  _buildDetailRow('Country', _bankDetails!.country),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: _bankDetails!.verified ? Colors.green[100] : Colors.orange[100],
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          _bankDetails!.verified ? '✅ Verified' : '⏳ Pending Verification',
                          style: TextStyle(
                            fontSize: 12,
                            color: _bankDetails!.verified ? Colors.green[900] : Colors.orange[900],
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () => _showBankDetailsModal(context, existing: _bankDetails),
                icon: const Icon(Icons.edit),
                label: const Text('Edit Bank Account'),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildDetailRow(String label, String value) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 12,
            color: Colors.grey,
            fontWeight: FontWeight.w500,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          value,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }

  Widget _buildBreakdownRow(
    String label,
    String value, {
    bool isHighlight = false,
    Color? color,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 13,
            fontWeight: isHighlight ? FontWeight.w600 : FontWeight.normal,
            color: color,
          ),
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: 13,
            fontWeight: isHighlight ? FontWeight.w600 : FontWeight.normal,
            color: color,
          ),
        ),
      ],
    );
  }

  void _showRequestPayoutModal(BuildContext context, EarningsSummary summary) {
    showDialog(
      context: context,
      builder: (context) => _RequestPayoutDialog(
        pendingBalance: summary.pendingBalance,
        currency: summary.currency,
        repository: _repository,
        onSuccess: () {
          Navigator.pop(context);
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Payout request submitted!')),
          );
          _loadInitialData();
        },
      ),
    );
  }

  void _showBankDetailsModal(
    BuildContext context, {
    BankDetails? existing,
  }) {
    showDialog(
      context: context,
      builder: (context) => _BankDetailsDialog(
        existing: existing,
        repository: _repository,
        onSuccess: () {
          Navigator.pop(context);
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Bank details updated!')),
          );
          _loadInitialData();
        },
      ),
    );
  }
}

class _RequestPayoutDialog extends StatefulWidget {
  final double pendingBalance;
  final String currency;
  final EarningsRepository repository;
  final VoidCallback onSuccess;

  const _RequestPayoutDialog({
    required this.pendingBalance,
    required this.currency,
    required this.repository,
    required this.onSuccess,
  });

  @override
  State<_RequestPayoutDialog> createState() => _RequestPayoutDialogState();
}

class _RequestPayoutDialogState extends State<_RequestPayoutDialog> {
  final _amountController = TextEditingController();
  bool _isSubmitting = false;

  @override
  void dispose() {
    _amountController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Request Payout'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text('Available: ${widget.pendingBalance.toStringAsFixed(2)} ${widget.currency}'),
          const SizedBox(height: 16),
          TextField(
            controller: _amountController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(
              labelText: 'Amount (minimum 100 ${widget.currency})',
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              prefixText: '${widget.currency} ',
            ),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        ElevatedButton(
          onPressed: _isSubmitting ? null : _submit,
          child: _isSubmitting
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('Request'),
        ),
      ],
    );
  }

  Future<void> _submit() async {
    final amount = double.tryParse(_amountController.text);
    if (amount == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Invalid amount')),
      );
      return;
    }

    if (amount < 100) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Minimum payout is 100 ${widget.currency}')),
      );
      return;
    }

    if (amount > widget.pendingBalance) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Insufficient balance')),
      );
      return;
    }

    setState(() => _isSubmitting = true);

    try {
      await widget.repository.requestPayout(
        amount: amount,
        currency: widget.currency,
      );
      widget.onSuccess();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e')),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSubmitting = false);
      }
    }
  }
}

class _BankDetailsDialog extends StatefulWidget {
  final BankDetails? existing;
  final EarningsRepository repository;
  final VoidCallback onSuccess;

  const _BankDetailsDialog({
    required this.existing,
    required this.repository,
    required this.onSuccess,
  });

  @override
  State<_BankDetailsDialog> createState() => _BankDetailsDialogState();
}

class _BankDetailsDialogState extends State<_BankDetailsDialog> {
  late final TextEditingController _ibanController;
  late final TextEditingController _nameController;
  late final TextEditingController _bankController;
  String _selectedCountry = 'SA';
  bool _isSubmitting = false;

  final countries = ['SA', 'AE', 'KW', 'QA', 'BH', 'OM'];

  @override
  void initState() {
    super.initState();
    _ibanController = TextEditingController(text: widget.existing?.iban ?? '');
    _nameController = TextEditingController(text: widget.existing?.accountHolder ?? '');
    _bankController = TextEditingController(text: widget.existing?.bankName ?? '');
    _selectedCountry = widget.existing?.country ?? 'SA';
  }

  @override
  void dispose() {
    _ibanController.dispose();
    _nameController.dispose();
    _bankController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Bank Account Details'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            DropdownButtonFormField<String>(
              value: _selectedCountry,
              decoration: InputDecoration(
                labelText: 'Country',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              items: countries.map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
              onChanged: (val) {
                if (val != null) setState(() => _selectedCountry = val);
              },
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _ibanController,
              decoration: InputDecoration(
                labelText: 'IBAN',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _nameController,
              decoration: InputDecoration(
                labelText: 'Account Holder Name',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _bankController,
              decoration: InputDecoration(
                labelText: 'Bank Name',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
              ),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        ElevatedButton(
          onPressed: _isSubmitting ? null : _submit,
          child: _isSubmitting
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('Save'),
        ),
      ],
    );
  }

  Future<void> _submit() async {
    if (_ibanController.text.isEmpty ||
        _nameController.text.isEmpty ||
        _bankController.text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('All fields are required')),
      );
      return;
    }

    setState(() => _isSubmitting = true);

    try {
      await widget.repository.updateBankDetails(
        iban: _ibanController.text.trim(),
        accountHolder: _nameController.text.trim(),
        bankName: _bankController.text.trim(),
        country: _selectedCountry,
      );
      widget.onSuccess();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e')),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isSubmitting = false);
      }
    }
  }
}
