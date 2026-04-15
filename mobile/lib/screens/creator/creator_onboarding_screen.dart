import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

const List<String> _categories = [
  'Education', 'Technology', 'Business', 'Health & Fitness',
  'Arts & Design', 'Music', 'Photography', 'Marketing',
  'Personal Development', 'Finance', 'Cooking', 'Languages',
];

class CreatorOnboardingScreen extends StatefulWidget {
  const CreatorOnboardingScreen({super.key});
  @override
  State<CreatorOnboardingScreen> createState() => _CreatorOnboardingScreenState();
}

class _CreatorOnboardingScreenState extends State<CreatorOnboardingScreen> {
  final _pageController = PageController();
  int _currentStep = 0;
  bool _isLoading = false;
  final _brandNameController = TextEditingController();
  final _taglineController = TextEditingController();
  final _bioController = TextEditingController();
  final _websiteController = TextEditingController();
  final _youtubeController = TextEditingController();
  final _instagramController = TextEditingController();
  final _twitterController = TextEditingController();
  final _linkedinController = TextEditingController();
  final Set<String> _selectedCategories = {};

  @override
  void dispose() {
    _pageController.dispose(); _brandNameController.dispose(); _taglineController.dispose();
    _bioController.dispose(); _websiteController.dispose(); _youtubeController.dispose();
    _instagramController.dispose(); _twitterController.dispose(); _linkedinController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;
    if (_brandNameController.text.trim().isEmpty) { _showError('Brand name is required'); return; }
    if (_selectedCategories.isEmpty) { _showError('Select at least one category'); return; }
    setState(() => _isLoading = true);
    try {
      final socialLinks = <String, String>{};
      if (_websiteController.text.trim().isNotEmpty) socialLinks['website'] = _websiteController.text.trim();
      if (_youtubeController.text.trim().isNotEmpty) socialLinks['youtube'] = _youtubeController.text.trim();
      if (_instagramController.text.trim().isNotEmpty) socialLinks['instagram'] = _instagramController.text.trim();
      if (_twitterController.text.trim().isNotEmpty) socialLinks['twitter'] = _twitterController.text.trim();
      if (_linkedinController.text.trim().isNotEmpty) socialLinks['linkedin'] = _linkedinController.text.trim();
      await FirebaseFirestore.instance.collection('users').doc(user.uid).update({
        'brandName': _brandNameController.text.trim(), 'tagline': _taglineController.text.trim(), 'bio': _bioController.text.trim(),
        'categories': _selectedCategories.toList(), 'socialLinks': socialLinks, 'creatorSince': DateTime.now().toIso8601String(),
        'isCreatorVerified': false, 'subscriptionTier': 'free', 'updatedAt': DateTime.now().toIso8601String(),
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Creator profile set up!'), backgroundColor: AppColors.success));
        context.go('/home');
      }
    } catch (e) { _showError('Failed to save profile'); }
    finally { if (mounted) setState(() => _isLoading = false); }
  }

  void _showError(String msg) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg), backgroundColor: AppColors.error));

  void _nextStep() {
    if (_currentStep == 0 && _brandNameController.text.trim().isEmpty) { _showError('Brand name is required'); return; }
    _pageController.nextPage(duration: const Duration(milliseconds: 300), curve: Curves.easeInOut);
    setState(() => _currentStep++);
  }

  void _prevStep() {
    _pageController.previousPage(duration: const Duration(milliseconds: 300), curve: Curves.easeInOut);
    setState(() => _currentStep--);
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(title: Text('Creator Setup', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal),
      body: Column(children: [
        Padding(padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
          child: Row(children: List.generate(3, (i) => Expanded(child: AnimatedContainer(
            duration: const Duration(milliseconds: 300), height: 4, margin: const EdgeInsets.symmetric(horizontal: 2),
            decoration: BoxDecoration(color: i <= _currentStep ? premium.deepTeal : Colors.grey.shade300, borderRadius: BorderRadius.circular(2)),
          ))))),
        Expanded(child: PageView(controller: _pageController, physics: const NeverScrollableScrollPhysics(),
          children: [_buildBrandStep(premium), _buildCategoriesStep(premium), _buildSocialsStep(premium)])),
        Padding(padding: const EdgeInsets.all(24), child: Row(children: [
          if (_currentStep > 0) Expanded(child: OutlinedButton(onPressed: _prevStep,
            style: OutlinedButton.styleFrom(foregroundColor: premium.deepCharcoal, side: BorderSide(color: premium.deepTeal),
              padding: const EdgeInsets.symmetric(vertical: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: Text('Back', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600)))),
          if (_currentStep > 0) const SizedBox(width: 12),
          Expanded(flex: 2, child: ElevatedButton(
            onPressed: _isLoading ? null : (_currentStep < 2 ? _nextStep : _submit),
            style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
              padding: const EdgeInsets.symmetric(vertical: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: _isLoading
                ? SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: premium.deepCharcoal))
                : Text(_currentStep < 2 ? 'Next' : 'Launch Profile', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
          )),
        ])),
      ]),
    );
  }

  Widget _buildBrandStep(EduBeesPremiumTheme premium) {
    return SingleChildScrollView(padding: const EdgeInsets.all(24), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Set Up Your Brand', style: GoogleFonts.plusJakartaSans(fontSize: 24, fontWeight: FontWeight.w700, color: premium.deepCharcoal))
          .animate().fadeIn(duration: 400.ms).slideY(begin: 0.1, end: 0),
      const SizedBox(height: 8),
      Text('Tell your audience who you are.', style: GoogleFonts.inter(color: AppColors.textSecondary)),
      const SizedBox(height: 24),
      PremiumCard(child: Padding(padding: const EdgeInsets.all(20), child: Column(children: [
        TextField(controller: _brandNameController, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Brand Name *', hintText: 'e.g., CodeWithAli', labelStyle: GoogleFonts.inter())),
        const SizedBox(height: 16),
        TextField(controller: _taglineController, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Tagline', hintText: 'e.g., Learn to code from scratch', labelStyle: GoogleFonts.inter()), maxLength: 120),
        const SizedBox(height: 16),
        TextField(controller: _bioController, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Bio', hintText: 'Tell your audience about yourself...', alignLabelWithHint: true, labelStyle: GoogleFonts.inter()), maxLines: 4, maxLength: 1000),
      ]))),
    ]));
  }

  Widget _buildCategoriesStep(EduBeesPremiumTheme premium) {
    return SingleChildScrollView(padding: const EdgeInsets.all(24), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Choose Categories', style: GoogleFonts.plusJakartaSans(fontSize: 24, fontWeight: FontWeight.w700, color: premium.deepCharcoal))
          .animate().fadeIn(duration: 400.ms).slideY(begin: 0.1, end: 0),
      const SizedBox(height: 8),
      Text('Help members discover your content.', style: GoogleFonts.inter(color: AppColors.textSecondary)),
      const SizedBox(height: 24),
      Wrap(spacing: 8, runSpacing: 8, children: _categories.map((cat) {
        final selected = _selectedCategories.contains(cat);
        return FilterChip(label: Text(cat), selected: selected,
          onSelected: (val) => setState(() { if (val) _selectedCategories.add(cat); else _selectedCategories.remove(cat); }),
          selectedColor: premium.deepTeal, checkmarkColor: Colors.white,
          labelStyle: GoogleFonts.inter(fontSize: 13, color: selected ? Colors.white : premium.deepCharcoal),
          side: BorderSide(color: selected ? premium.deepTeal : Colors.grey.shade300),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)));
      }).toList()),
    ]));
  }

  Widget _buildSocialsStep(EduBeesPremiumTheme premium) {
    return SingleChildScrollView(padding: const EdgeInsets.all(24), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Connect Socials', style: GoogleFonts.plusJakartaSans(fontSize: 24, fontWeight: FontWeight.w700, color: premium.deepCharcoal))
          .animate().fadeIn(duration: 400.ms).slideY(begin: 0.1, end: 0),
      const SizedBox(height: 8),
      Text('Link your profiles to grow your audience.', style: GoogleFonts.inter(color: AppColors.textSecondary)),
      const SizedBox(height: 24),
      PremiumCard(child: Padding(padding: const EdgeInsets.all(20), child: Column(children: [
        _socialField(premium, _websiteController, 'Website', Icons.language),
        _socialField(premium, _youtubeController, 'YouTube', Icons.play_circle_outline),
        _socialField(premium, _instagramController, 'Instagram', Icons.camera_alt_outlined),
        _socialField(premium, _twitterController, 'Twitter', Icons.alternate_email),
        _socialField(premium, _linkedinController, 'LinkedIn', Icons.work_outline),
      ]))),
    ]));
  }

  Widget _socialField(EduBeesPremiumTheme premium, TextEditingController ctrl, String label, IconData icon) {
    return Padding(padding: const EdgeInsets.only(bottom: 16), child: TextField(
      controller: ctrl, style: GoogleFonts.inter(),
      decoration: InputDecoration(labelText: label, prefixIcon: Icon(icon, color: premium.deepTeal), labelStyle: GoogleFonts.inter()),
    ));
  }
}
