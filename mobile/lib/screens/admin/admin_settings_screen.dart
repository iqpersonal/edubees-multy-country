import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class AdminSettingsScreen extends StatefulWidget {
  const AdminSettingsScreen({super.key});
  @override
  State<AdminSettingsScreen> createState() => _AdminSettingsScreenState();
}

class _AdminSettingsScreenState extends State<AdminSettingsScreen> {
  final _db = FirebaseFirestore.instance;
  bool _loading = true;
  bool _saving = false;

  final _platformNameCtrl = TextEditingController(text: 'EduBees');
  final _supportEmailCtrl = TextEditingController();
  final _contactPhoneCtrl = TextEditingController();
  String _currency = 'INR';
  final _minPayoutCtrl = TextEditingController(text: '500');
  final _commissionCtrl = TextEditingController(text: '15');
  final _maxClassSizeCtrl = TextEditingController(text: '30');
  final _defaultDurationCtrl = TextEditingController(text: '60');

  bool _enableLiveClasses = true;
  bool _enableRecordedClasses = true;
  bool _enableAIHelper = true;
  bool _enableQuiz = true;
  bool _allowTeacherRegistration = true;
  bool _requireTeacherVerification = true;

  bool _maintenanceMode = false;
  final _maintenanceMessageCtrl = TextEditingController();

  @override
  void initState() { super.initState(); _loadSettings(); }

  @override
  void dispose() {
    _platformNameCtrl.dispose(); _supportEmailCtrl.dispose(); _contactPhoneCtrl.dispose();
    _minPayoutCtrl.dispose(); _commissionCtrl.dispose(); _maxClassSizeCtrl.dispose();
    _defaultDurationCtrl.dispose(); _maintenanceMessageCtrl.dispose(); super.dispose();
  }

  Future<void> _loadSettings() async {
    setState(() => _loading = true);
    try {
      final doc = await _db.collection('settings').doc('platform').get();
      if (doc.exists) {
        final d = doc.data()!;
        _platformNameCtrl.text = d['platformName'] ?? 'EduBees';
        _supportEmailCtrl.text = d['supportEmail'] ?? '';
        _contactPhoneCtrl.text = d['contactPhone'] ?? '';
        _currency = d['currency'] ?? 'INR';
        _minPayoutCtrl.text = (d['minPayoutAmount'] ?? 500).toString();
        _commissionCtrl.text = (d['commissionPercent'] ?? 15).toString();
        _maxClassSizeCtrl.text = (d['maxClassSize'] ?? 30).toString();
        _defaultDurationCtrl.text = (d['defaultDuration'] ?? 60).toString();
        _enableLiveClasses = d['enableLiveClasses'] ?? true;
        _enableRecordedClasses = d['enableRecordedClasses'] ?? true;
        _enableAIHelper = d['enableAIHelper'] ?? true;
        _enableQuiz = d['enableQuiz'] ?? true;
        _allowTeacherRegistration = d['allowTeacherRegistration'] ?? true;
        _requireTeacherVerification = d['requireTeacherVerification'] ?? true;
        _maintenanceMode = d['maintenanceMode'] ?? false;
        _maintenanceMessageCtrl.text = d['maintenanceMessage'] ?? '';
      }
    } catch (e) { debugPrint('Error loading settings: $e'); }
    setState(() => _loading = false);
  }

  Future<void> _saveSettings() async {
    setState(() => _saving = true);
    try {
      await _db.collection('settings').doc('platform').set({
        'platformName': _platformNameCtrl.text.trim(),
        'supportEmail': _supportEmailCtrl.text.trim(),
        'contactPhone': _contactPhoneCtrl.text.trim(),
        'currency': _currency,
        'minPayoutAmount': double.tryParse(_minPayoutCtrl.text) ?? 500,
        'commissionPercent': double.tryParse(_commissionCtrl.text) ?? 15,
        'maxClassSize': int.tryParse(_maxClassSizeCtrl.text) ?? 30,
        'defaultDuration': int.tryParse(_defaultDurationCtrl.text) ?? 60,
        'enableLiveClasses': _enableLiveClasses,
        'enableRecordedClasses': _enableRecordedClasses,
        'enableAIHelper': _enableAIHelper,
        'enableQuiz': _enableQuiz,
        'allowTeacherRegistration': _allowTeacherRegistration,
        'requireTeacherVerification': _requireTeacherVerification,
        'maintenanceMode': _maintenanceMode,
        'maintenanceMessage': _maintenanceMessageCtrl.text.trim(),
        'updatedAt': FieldValue.serverTimestamp(),
      }, SetOptions(merge: true));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('Settings saved successfully', style: GoogleFonts.inter(color: Colors.white)),
          backgroundColor: Colors.green, behavior: SnackBarBehavior.floating,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8))));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error saving: $e')));
      }
    }
    setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Settings', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal,
        automaticallyImplyLeading: false,
        actions: [
          TextButton.icon(
            onPressed: _saving ? null : _saveSettings,
            icon: _saving
                ? SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: premium.honeyGold))
                : Icon(Icons.save, color: premium.honeyGold),
            label: Text('Save', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.honeyGold))),
        ],
      ),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : ListView(padding: const EdgeInsets.all(16), children: [
              _sectionHeader('General', premium),
              PremiumCard(child: Padding(padding: const EdgeInsets.all(16), child: Column(children: [
                _buildTextField('Platform Name', _platformNameCtrl, premium),
                _buildTextField('Support Email', _supportEmailCtrl, premium, keyboard: TextInputType.emailAddress),
                _buildTextField('Contact Phone', _contactPhoneCtrl, premium, keyboard: TextInputType.phone),
              ]))),
              const SizedBox(height: 24),
              _sectionHeader('Financial', premium),
              PremiumCard(child: Padding(padding: const EdgeInsets.all(16), child: Column(children: [
                DropdownButtonFormField<String>(
                  initialValue: _currency, style: GoogleFonts.inter(color: premium.deepCharcoal),
                  decoration: InputDecoration(labelText: 'Currency', labelStyle: GoogleFonts.inter(),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
                  items: ['INR', 'USD'].map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
                  onChanged: (v) => setState(() => _currency = v!)),
                const SizedBox(height: 12),
                Row(children: [
                  Expanded(child: _buildTextField('Min Payout', _minPayoutCtrl, premium, keyboard: TextInputType.number)),
                  const SizedBox(width: 12),
                  Expanded(child: _buildTextField('Commission %', _commissionCtrl, premium, keyboard: TextInputType.number)),
                ]),
              ]))),
              const SizedBox(height: 24),
              _sectionHeader('Class Defaults', premium),
              PremiumCard(child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [
                Expanded(child: _buildTextField('Max Size', _maxClassSizeCtrl, premium, keyboard: TextInputType.number)),
                const SizedBox(width: 12),
                Expanded(child: _buildTextField('Duration (min)', _defaultDurationCtrl, premium, keyboard: TextInputType.number)),
              ]))),
              const SizedBox(height: 24),
              _sectionHeader('Feature Toggles', premium),
              PremiumCard(child: Column(children: [
                _buildSwitch('Live Classes', _enableLiveClasses, (v) => setState(() => _enableLiveClasses = v), premium),
                _buildSwitch('Recorded Classes', _enableRecordedClasses, (v) => setState(() => _enableRecordedClasses = v), premium),
                _buildSwitch('AI Helper', _enableAIHelper, (v) => setState(() => _enableAIHelper = v), premium),
                _buildSwitch('AI Quiz', _enableQuiz, (v) => setState(() => _enableQuiz = v), premium),
                _buildSwitch('Teacher Registration', _allowTeacherRegistration, (v) => setState(() => _allowTeacherRegistration = v), premium),
                _buildSwitch('Require Verification', _requireTeacherVerification, (v) => setState(() => _requireTeacherVerification = v), premium),
              ])),
              const SizedBox(height: 24),
              _sectionHeader('Maintenance', premium),
              PremiumCard(child: Column(children: [
                _buildSwitch('Maintenance Mode', _maintenanceMode, (v) => setState(() => _maintenanceMode = v), premium),
                if (_maintenanceMode)
                  Padding(padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    child: _buildTextField('Maintenance Message', _maintenanceMessageCtrl, premium, maxLines: 3)),
              ])),
              const SizedBox(height: 40),
            ]),
    );
  }

  Widget _sectionHeader(String title, EduBeesPremiumTheme premium) {
    return Padding(padding: const EdgeInsets.only(bottom: 12),
      child: Text(title, style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepTeal)));
  }

  Widget _buildTextField(String label, TextEditingController ctrl, EduBeesPremiumTheme premium,
      {TextInputType? keyboard, int maxLines = 1}) {
    return Padding(padding: const EdgeInsets.only(bottom: 12), child: TextField(
      controller: ctrl, keyboardType: keyboard, maxLines: maxLines,
      style: GoogleFonts.inter(color: premium.deepCharcoal),
      decoration: InputDecoration(labelText: label, labelStyle: GoogleFonts.inter(),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(premium.tileRadius)))));
  }

  Widget _buildSwitch(String label, bool value, ValueChanged<bool> onChanged, EduBeesPremiumTheme premium) {
    return SwitchListTile(
      title: Text(label, style: GoogleFonts.inter(color: premium.deepCharcoal)),
      value: value, onChanged: onChanged,
      activeThumbColor: premium.deepTeal, contentPadding: const EdgeInsets.symmetric(horizontal: 16));
  }
}
