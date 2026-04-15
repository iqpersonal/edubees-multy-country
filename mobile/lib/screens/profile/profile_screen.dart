import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../core/providers/auth_provider.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});
  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _bioController = TextEditingController();
  final _hourlyRateController = TextEditingController();
  List<String> _subjects = [];
  String? _curriculum;
  bool _isLoading = true;
  bool _isSaving = false;
  String _role = 'student';

  final List<String> _availableSubjects = [
    'Mathematics', 'Physics', 'Chemistry', 'Biology', 'English',
    'Arabic', 'Computer Science', 'History', 'Geography', 'Economics',
  ];
  final List<String> _curriculumOptions = ['Saudi National', 'International', 'British', 'American', 'IB'];

  @override
  void initState() { super.initState(); _loadProfile(); }

  @override
  void dispose() { _nameController.dispose(); _bioController.dispose(); _hourlyRateController.dispose(); super.dispose(); }

  Future<void> _loadProfile() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;
    final doc = await FirebaseFirestore.instance.collection('users').doc(user.uid).get();
    final data = doc.data() ?? {};
    setState(() {
      _role = data['role'] ?? 'student';
      _nameController.text = data['name'] ?? '';
      _bioController.text = data['bio'] ?? '';
      _hourlyRateController.text = (data['hourlyRate'] ?? '').toString();
      _subjects = List<String>.from(data['subjects'] ?? []);
      _curriculum = data['curriculum'];
      _isLoading = false;
    });
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _isSaving = true);
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;
    final updates = <String, dynamic>{'name': _nameController.text.trim(), 'updatedAt': FieldValue.serverTimestamp()};
    if (_role == 'tutor') {
      updates['bio'] = _bioController.text.trim();
      updates['subjects'] = _subjects;
      updates['curriculum'] = _curriculum;
      final rate = double.tryParse(_hourlyRateController.text.trim());
      if (rate != null) updates['hourlyRate'] = rate;
    }
    await FirebaseFirestore.instance.collection('users').doc(user.uid).update(updates);
    ref.invalidate(userModelProvider);
    setState(() => _isSaving = false);
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Profile updated'), backgroundColor: AppColors.success));
  }

  Future<void> _signOut() async { await ref.read(authActionsProvider.notifier).signOut(); }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    if (_isLoading) return Scaffold(backgroundColor: premium.softIvory, body: Center(child: CircularProgressIndicator(color: premium.deepTeal)));

    final user = FirebaseAuth.instance.currentUser;
    final initial = (_nameController.text.isNotEmpty ? _nameController.text[0] : '?').toUpperCase();

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(child: _buildHeader(premium, initial, user)),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 24, 24, 100),
              child: Form(
                key: _formKey,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  PremiumCard(
                    animationIndex: 0,
                    padding: const EdgeInsets.all(20),
                    child: TextFormField(
                      controller: _nameController,
                      style: GoogleFonts.inter(fontSize: 15),
                      decoration: InputDecoration(
                        labelText: 'Full Name', labelStyle: GoogleFonts.inter(color: AppColors.textSecondary),
                        prefixIcon: Icon(Icons.person_outline_rounded, color: premium.deepTeal),
                        focusedBorder: UnderlineInputBorder(borderSide: BorderSide(color: premium.deepTeal)),
                      ),
                      validator: (v) => (v == null || v.trim().isEmpty) ? 'Name is required' : null,
                    ),
                  ),
                  if (_role == 'tutor') ...[
                    const SizedBox(height: 16),
                    PremiumCard(
                      animationIndex: 1,
                      padding: const EdgeInsets.all(20),
                      child: Column(children: [
                        TextFormField(
                          controller: _bioController, maxLines: 3,
                          style: GoogleFonts.inter(fontSize: 15),
                          decoration: InputDecoration(
                            labelText: 'Bio', labelStyle: GoogleFonts.inter(color: AppColors.textSecondary),
                            prefixIcon: Icon(Icons.info_outline_rounded, color: premium.deepTeal),
                            focusedBorder: UnderlineInputBorder(borderSide: BorderSide(color: premium.deepTeal)),
                          ),
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _hourlyRateController, keyboardType: TextInputType.number,
                          style: GoogleFonts.inter(fontSize: 15),
                          decoration: InputDecoration(
                            labelText: 'Hourly Rate (INR)', labelStyle: GoogleFonts.inter(color: AppColors.textSecondary),
                            prefixIcon: Icon(Icons.monetization_on_outlined, color: premium.deepTeal),
                            focusedBorder: UnderlineInputBorder(borderSide: BorderSide(color: premium.deepTeal)),
                          ),
                        ),
                        const SizedBox(height: 16),
                        DropdownButtonFormField<String>(
                          value: _curriculum,
                          style: GoogleFonts.inter(fontSize: 15, color: premium.deepCharcoal),
                          decoration: InputDecoration(
                            labelText: 'Curriculum', labelStyle: GoogleFonts.inter(color: AppColors.textSecondary),
                            prefixIcon: Icon(Icons.school_outlined, color: premium.deepTeal),
                            focusedBorder: UnderlineInputBorder(borderSide: BorderSide(color: premium.deepTeal)),
                          ),
                          items: _curriculumOptions.map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
                          onChanged: (v) => setState(() => _curriculum = v),
                        ),
                      ]),
                    ),
                    const SizedBox(height: 16),
                    PremiumCard(
                      animationIndex: 2,
                      padding: const EdgeInsets.all(20),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Subjects', style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8, runSpacing: 8,
                          children: _availableSubjects.map((s) {
                            final selected = _subjects.contains(s);
                            return FilterChip(
                              label: Text(s, style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w500, color: selected ? Colors.white : premium.deepCharcoal)),
                              selected: selected,
                              selectedColor: premium.deepTeal,
                              backgroundColor: Colors.white,
                              checkmarkColor: Colors.white,
                              side: BorderSide(color: selected ? premium.deepTeal : AppColors.border),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                              onSelected: (val) => setState(() { val ? _subjects.add(s) : _subjects.remove(s); }),
                            );
                          }).toList(),
                        ),
                      ]),
                    ),
                  ],
                  const SizedBox(height: 24),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _isSaving ? null : _saveProfile,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal, elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                      ),
                      child: _isSaving
                          ? SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: premium.deepCharcoal, strokeWidth: 2))
                          : Text('Save Profile', style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w600)),
                    ),
                  ).animate().fadeIn(delay: 300.ms, duration: 400.ms),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: _signOut,
                      icon: const Icon(Icons.logout_rounded, color: AppColors.error, size: 20),
                      label: Text('Sign Out', style: GoogleFonts.inter(color: AppColors.error, fontWeight: FontWeight.w500)),
                      style: OutlinedButton.styleFrom(
                        side: const BorderSide(color: AppColors.error),
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                      ),
                    ),
                  ),
                ]),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader(EduBeesPremiumTheme premium, String initial, User? user) {
    final topPadding = MediaQuery.of(context).padding.top;
    return Container(
      width: double.infinity,
      padding: EdgeInsets.only(top: topPadding + 20, bottom: 32),
      decoration: BoxDecoration(gradient: premium.headerGradient),
      child: CustomPaint(
        painter: HoneycombPainter(color: premium.honeyGold, hexSize: 30, opacity: 0.05),
        child: Column(children: [
          Container(
            decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: premium.honeyGold, width: 3)),
            child: CircleAvatar(
              radius: 44, backgroundColor: Colors.white.withValues(alpha: 0.15),
              child: Text(initial, style: GoogleFonts.plusJakartaSans(color: Colors.white, fontSize: 32, fontWeight: FontWeight.w700)),
            ),
          ),
          const SizedBox(height: 12),
          Text(user?.email ?? '', style: GoogleFonts.inter(color: Colors.white.withValues(alpha: 0.7), fontSize: 14)),
          const SizedBox(height: 6),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 5),
            decoration: BoxDecoration(color: premium.honeyGold, borderRadius: BorderRadius.circular(20)),
            child: Text(_role.toUpperCase(), style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w700, color: premium.deepCharcoal, letterSpacing: 0.5)),
          ),
        ]),
      ),
    ).animate().fadeIn(duration: 400.ms);
  }
}
