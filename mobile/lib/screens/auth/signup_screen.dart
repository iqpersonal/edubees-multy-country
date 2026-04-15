import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/edubees_button.dart';
import '../../widgets/common/honeycomb_painter.dart';

class SignupScreen extends ConsumerStatefulWidget {
  const SignupScreen({super.key});
  @override
  ConsumerState<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends ConsumerState<SignupScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _isLoading = false;
  String? _errorMessage;
  String _selectedRole = 'student';

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _handleSignup() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() { _isLoading = true; _errorMessage = null; });
    try {
      await ref.read(authActionsProvider.notifier).signUp(
            name: _nameController.text, email: _emailController.text,
            password: _passwordController.text, role: _selectedRole,
          );
    } on FirebaseAuthException catch (e) {
      setState(() {
        _errorMessage = switch (e.code) {
          'email-already-in-use' => 'Email already registered',
          'invalid-email' => 'Invalid email address',
          'weak-password' => 'Password is too weak',
          _ => 'Signup failed. Please try again.',
        };
      });
    } catch (e) {
      setState(() => _errorMessage = 'An unexpected error occurred');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Gradient header
            Container(
              width: double.infinity,
              height: 180,
              decoration: BoxDecoration(gradient: premium.headerGradient),
              child: CustomPaint(
                painter: HoneycombPainter(color: premium.honeyGold, hexSize: 28, opacity: 0.05),
                child: SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Row(
                      children: [
                        IconButton(
                          icon: const Icon(Icons.arrow_back, color: Colors.white),
                          onPressed: () => context.pop(),
                        ),
                        const Spacer(),
                        Text('Create Account',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 22, fontWeight: FontWeight.w700,
                              color: Colors.white, letterSpacing: -0.01,
                            )),
                        const Spacer(),
                        const SizedBox(width: 48),
                      ],
                    ),
                  ),
                ),
              ),
            ),

            // Form card
            Transform.translate(
              offset: const Offset(0, -30),
              child: Container(
                margin: const EdgeInsets.symmetric(horizontal: 24),
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(premium.cardRadius),
                  boxShadow: [premium.softShadow],
                ),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text('Join EduBees and start learning',
                        style: GoogleFonts.inter(fontSize: 15, color: AppColors.textSecondary),
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 24),
                      if (_errorMessage != null) ...[
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.error.withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: AppColors.error.withValues(alpha: 0.2)),
                          ),
                          child: Row(children: [
                            const Icon(Icons.error_outline, color: AppColors.error, size: 20),
                            const SizedBox(width: 8),
                            Expanded(child: Text(_errorMessage!, style: const TextStyle(color: AppColors.error, fontSize: 14))),
                          ]),
                        ),
                        const SizedBox(height: 16),
                      ],
                      EduBeesTextField(controller: _nameController, label: 'Full Name', hint: 'Enter your full name',
                        prefixIcon: Icons.person_outlined, textInputAction: TextInputAction.next,
                        validator: (v) => (v == null || v.trim().isEmpty) ? 'Name is required' : null),
                      const SizedBox(height: 16),
                      EduBeesTextField(controller: _emailController, label: 'Email', hint: 'Enter your email',
                        prefixIcon: Icons.email_outlined, keyboardType: TextInputType.emailAddress,
                        textInputAction: TextInputAction.next,
                        validator: (v) {
                          if (v == null || v.trim().isEmpty) return 'Email is required';
                          if (!RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(v.trim())) return 'Enter a valid email';
                          return null;
                        }),
                      const SizedBox(height: 16),
                      EduBeesTextField(controller: _passwordController, label: 'Password', hint: 'Minimum 6 characters',
                        prefixIcon: Icons.lock_outlined, obscureText: _obscurePassword,
                        textInputAction: TextInputAction.done,
                        suffixIcon: IconButton(
                          icon: Icon(_obscurePassword ? Icons.visibility_off_outlined : Icons.visibility_outlined, size: 20),
                          onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                        ),
                        validator: (v) {
                          if (v == null || v.isEmpty) return 'Password is required';
                          if (v.length < 6) return 'Password must be at least 6 characters';
                          return null;
                        }),
                      const SizedBox(height: 24),
                      Text('I am a', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(child: _RoleCard(
                            title: 'Student', icon: Icons.school_outlined,
                            isSelected: _selectedRole == 'student',
                            onTap: () => setState(() => _selectedRole = 'student'),
                          )),
                          const SizedBox(width: 12),
                          Expanded(child: _RoleCard(
                            title: 'Tutor', icon: Icons.cast_for_education_outlined,
                            isSelected: _selectedRole == 'tutor',
                            onTap: () => setState(() => _selectedRole = 'tutor'),
                          )),
                        ],
                      ),
                      const SizedBox(height: 28),
                      EduBeesButton(text: 'Create Account', onPressed: _handleSignup, isLoading: _isLoading),
                      const SizedBox(height: 24),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text('Already have an account? ', style: GoogleFonts.inter(color: AppColors.textSecondary)),
                          GestureDetector(
                            onTap: () => context.pop(),
                            child: Text('Sign In', style: GoogleFonts.inter(color: premium.deepTeal, fontWeight: FontWeight.w600)),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ).animate().fadeIn(delay: 200.ms, duration: 500.ms).slideY(begin: 0.05, end: 0, duration: 500.ms),
            ),
          ],
        ),
      ),
    );
  }
}

class _RoleCard extends StatelessWidget {
  final String title;
  final IconData icon;
  final bool isSelected;
  final VoidCallback onTap;
  const _RoleCard({required this.title, required this.icon, required this.isSelected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(
          color: isSelected ? premium.honeyGold.withValues(alpha: 0.1) : Colors.white,
          borderRadius: BorderRadius.circular(premium.tileRadius),
          border: Border.all(
            color: isSelected ? premium.honeyGold : AppColors.border,
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Column(
          children: [
            Icon(icon, size: 32, color: isSelected ? premium.honeyGold : AppColors.textSecondary),
            const SizedBox(height: 8),
            Text(title, style: GoogleFonts.inter(
              fontWeight: FontWeight.w600,
              color: isSelected ? premium.honeyGold : AppColors.textSecondary,
            )),
          ],
        ),
      ),
    );
  }
}
