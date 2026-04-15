import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class CreateWorkshopScreen extends ConsumerStatefulWidget {
  const CreateWorkshopScreen({super.key});
  @override
  ConsumerState<CreateWorkshopScreen> createState() => _CreateWorkshopScreenState();
}

class _CreateWorkshopScreenState extends ConsumerState<CreateWorkshopScreen> {
  final _formKey = GlobalKey<FormState>();
  final _titleC = TextEditingController();
  final _descC = TextEditingController();
  final _priceC = TextEditingController(text: '0');
  final _maxC = TextEditingController(text: '100');
  final _durationC = TextEditingController(text: '60');
  DateTime? _scheduledAt;
  String _level = 'beginner';
  bool _submitting = false;

  @override
  void dispose() { _titleC.dispose(); _descC.dispose(); _priceC.dispose(); _maxC.dispose(); _durationC.dispose(); super.dispose(); }

  Future<void> _pickDateTime() async {
    final date = await showDatePicker(context: context,
      initialDate: DateTime.now().add(const Duration(days: 1)), firstDate: DateTime.now(), lastDate: DateTime.now().add(const Duration(days: 365)));
    if (date == null || !mounted) return;
    final time = await showTimePicker(context: context, initialTime: const TimeOfDay(hour: 18, minute: 0));
    if (time == null || !mounted) return;
    setState(() => _scheduledAt = DateTime(date.year, date.month, date.day, time.hour, time.minute));
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_scheduledAt == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please pick a date and time')));
      return;
    }
    setState(() => _submitting = true);
    // TODO: POST /workshops with body
    await Future.delayed(const Duration(milliseconds: 500));
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Workshop created!')));
      context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(title: Text('Create Workshop', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal),
      body: Form(key: _formKey, child: ListView(padding: const EdgeInsets.all(24), children: [
        PremiumCard(child: Padding(padding: const EdgeInsets.all(20), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Workshop Details', style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 16),
          TextFormField(controller: _titleC, style: GoogleFonts.inter(),
            decoration: InputDecoration(labelText: 'Title', labelStyle: GoogleFonts.inter()),
            validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null),
          const SizedBox(height: 16),
          TextFormField(controller: _descC, style: GoogleFonts.inter(), maxLines: 4,
            decoration: InputDecoration(labelText: 'Description', alignLabelWithHint: true, labelStyle: GoogleFonts.inter()),
            validator: (v) => v == null || v.trim().isEmpty ? 'Required' : null),
        ]))),
        const SizedBox(height: 16),
        PremiumCard(child: Padding(padding: const EdgeInsets.all(20), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Schedule', style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 16),
          InkWell(onTap: _pickDateTime, child: InputDecorator(
            decoration: InputDecoration(labelText: 'Date & Time', labelStyle: GoogleFonts.inter()),
            child: Text(_scheduledAt != null
                ? '${_scheduledAt!.day}/${_scheduledAt!.month}/${_scheduledAt!.year} ${_scheduledAt!.hour}:${_scheduledAt!.minute.toString().padLeft(2, '0')}'
                : 'Tap to pick',
              style: GoogleFonts.inter(color: _scheduledAt != null ? premium.deepCharcoal : AppColors.textSecondary)))),
          const SizedBox(height: 16),
          Row(children: [
            Expanded(child: TextFormField(controller: _durationC, style: GoogleFonts.inter(), keyboardType: TextInputType.number,
              decoration: InputDecoration(labelText: 'Duration (min)', labelStyle: GoogleFonts.inter()),
              validator: (v) { final n = int.tryParse(v ?? ''); if (n == null || n < 15 || n > 480) return '15-480'; return null; })),
            const SizedBox(width: 12),
            Expanded(child: TextFormField(controller: _maxC, style: GoogleFonts.inter(), keyboardType: TextInputType.number,
              decoration: InputDecoration(labelText: 'Max Attendees', labelStyle: GoogleFonts.inter()),
              validator: (v) { final n = int.tryParse(v ?? ''); if (n == null || n < 1) return 'Min 1'; return null; })),
          ]),
        ]))),
        const SizedBox(height: 16),
        PremiumCard(child: Padding(padding: const EdgeInsets.all(20), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Pricing & Level', style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 16),
          TextFormField(controller: _priceC, style: GoogleFonts.inter(), keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: 'Price (0 = free)', prefixText: 'INR ', labelStyle: GoogleFonts.inter())),
          const SizedBox(height: 16),
          DropdownButtonFormField<String>(value: _level,
            decoration: InputDecoration(labelText: 'Level', labelStyle: GoogleFonts.inter()),
            style: GoogleFonts.inter(color: premium.deepCharcoal),
            items: ['beginner', 'intermediate', 'advanced', 'all']
                .map((l) => DropdownMenuItem(value: l, child: Text('${l[0].toUpperCase()}${l.substring(1)}'))).toList(),
            onChanged: (v) => setState(() => _level = v!)),
        ]))),
        const SizedBox(height: 24),
        SizedBox(width: double.infinity, height: 52, child: ElevatedButton(
          onPressed: _submitting ? null : _submit,
          style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
          child: _submitting
              ? SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: premium.deepCharcoal))
              : Text('Create Workshop', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 16)),
        )),
      ])),
    );
  }
}
