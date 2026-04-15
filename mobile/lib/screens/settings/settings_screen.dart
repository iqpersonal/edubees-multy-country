import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/providers/settings_provider.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final settings = ref.watch(settingsProvider);
    final settingsNotifier = ref.read(settingsProvider.notifier);
    final user = FirebaseAuth.instance.currentUser;

    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Settings', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0,
        foregroundColor: premium.deepCharcoal,
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 100),
        children: [
          _sectionHeader(premium, 'Account'),
          PremiumCard(
            animationIndex: 0,
            child: ListTile(
              leading: Container(
                decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: premium.honeyGold, width: 2)),
                child: CircleAvatar(
                  backgroundColor: premium.deepTeal,
                  child: Text((user?.displayName ?? '?')[0].toUpperCase(),
                      style: GoogleFonts.plusJakartaSans(color: Colors.white, fontWeight: FontWeight.w700)),
                ),
              ),
              title: Text(user?.displayName ?? 'User', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600)),
              subtitle: Text(user?.email ?? '', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
              trailing: Icon(Icons.chevron_right_rounded, color: AppColors.textSecondary.withValues(alpha: 0.5)),
              onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const _ChangePasswordSheet())),
            ),
          ),
          const SizedBox(height: 24),
          _sectionHeader(premium, 'Appearance'),
          PremiumCard(
            animationIndex: 1,
            child: SwitchListTile(
              title: Text('Dark Mode', style: GoogleFonts.inter(fontWeight: FontWeight.w500)),
              subtitle: Text('Use dark theme throughout the app', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
              value: settings.isDarkMode,
              onChanged: (v) => settingsNotifier.setDarkMode(v),
              secondary: Icon(Icons.dark_mode_outlined, color: premium.deepTeal),
              activeColor: premium.deepTeal,
            ),
          ),
          const SizedBox(height: 24),
          _sectionHeader(premium, 'Notifications'),
          PremiumCard(
            animationIndex: 2,
            child: Column(children: [
              SwitchListTile(
                title: Text('Push Notifications', style: GoogleFonts.inter(fontWeight: FontWeight.w500)),
                subtitle: Text('Receive push notifications', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
                value: settings.notificationsEnabled,
                onChanged: (v) => settingsNotifier.setNotifications(v),
                secondary: Icon(Icons.notifications_outlined, color: premium.deepTeal),
                activeColor: premium.deepTeal,
              ),
              Divider(height: 1, color: AppColors.border.withValues(alpha: 0.5)),
              SwitchListTile(
                title: Text('Class Reminders', style: GoogleFonts.inter(fontWeight: FontWeight.w500)),
                subtitle: Text('Get reminded before classes', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
                value: settings.classReminders,
                onChanged: settings.notificationsEnabled ? (v) => settingsNotifier.setClassReminders(v) : null,
                secondary: Icon(Icons.alarm_outlined, color: premium.deepTeal),
                activeColor: premium.deepTeal,
              ),
              Divider(height: 1, color: AppColors.border.withValues(alpha: 0.5)),
              SwitchListTile(
                title: Text('Promotional Updates', style: GoogleFonts.inter(fontWeight: FontWeight.w500)),
                subtitle: Text('Receive offers and news', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
                value: settings.promotionalEmails,
                onChanged: settings.notificationsEnabled ? (v) => settingsNotifier.setPromotionalEmails(v) : null,
                secondary: Icon(Icons.campaign_outlined, color: premium.deepTeal),
                activeColor: premium.deepTeal,
              ),
            ]),
          ),
          const SizedBox(height: 24),
          _sectionHeader(premium, 'About'),
          PremiumCard(
            animationIndex: 3,
            child: Column(children: [
              ListTile(
                leading: Icon(Icons.info_outline_rounded, color: premium.deepTeal),
                title: Text('App Version', style: GoogleFonts.inter(fontWeight: FontWeight.w500)),
                trailing: Text('1.0.0', style: GoogleFonts.inter(color: AppColors.textSecondary)),
              ),
              Divider(height: 1, color: AppColors.border.withValues(alpha: 0.5)),
              ListTile(
                leading: Icon(Icons.description_outlined, color: premium.deepTeal),
                title: Text('Terms of Service', style: GoogleFonts.inter(fontWeight: FontWeight.w500)),
                trailing: Icon(Icons.chevron_right_rounded, color: AppColors.textSecondary.withValues(alpha: 0.5)),
                onTap: () {},
              ),
              Divider(height: 1, color: AppColors.border.withValues(alpha: 0.5)),
              ListTile(
                leading: Icon(Icons.privacy_tip_outlined, color: premium.deepTeal),
                title: Text('Privacy Policy', style: GoogleFonts.inter(fontWeight: FontWeight.w500)),
                trailing: Icon(Icons.chevron_right_rounded, color: AppColors.textSecondary.withValues(alpha: 0.5)),
                onTap: () {},
              ),
            ]),
          ),
          const SizedBox(height: 32),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: () async {
                final confirmed = await showDialog<bool>(
                  context: context,
                  builder: (ctx) => AlertDialog(
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.cardRadius)),
                    title: Text('Sign Out', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600)),
                    content: Text('Are you sure you want to sign out?', style: GoogleFonts.inter()),
                    actions: [
                      TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text('Cancel', style: GoogleFonts.inter(color: AppColors.textSecondary))),
                      TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text('Sign Out', style: GoogleFonts.inter(color: AppColors.error))),
                    ],
                  ),
                );
                if (confirmed == true) ref.read(authActionsProvider.notifier).signOut();
              },
              icon: const Icon(Icons.logout_rounded, color: AppColors.error, size: 20),
              label: Text('Sign Out', style: GoogleFonts.inter(color: AppColors.error, fontWeight: FontWeight.w500)),
              style: OutlinedButton.styleFrom(
                side: const BorderSide(color: AppColors.error),
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
              ),
            ),
          ),
          const SizedBox(height: 14),
          Center(
            child: TextButton(
              onPressed: () {
                showDialog(context: context, builder: (ctx) => AlertDialog(
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.cardRadius)),
                  title: Text('Delete Account', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600)),
                  content: Text('This action is irreversible. All your data will be permanently deleted.', style: GoogleFonts.inter()),
                  actions: [
                    TextButton(onPressed: () => Navigator.pop(ctx), child: Text('Cancel', style: GoogleFonts.inter(color: AppColors.textSecondary))),
                    TextButton(onPressed: () { Navigator.pop(ctx); ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please contact support to delete your account.'))); }, child: Text('Delete', style: GoogleFonts.inter(color: AppColors.error))),
                  ],
                ));
              },
              child: Text('Delete Account', style: GoogleFonts.inter(color: AppColors.error, fontSize: 13)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _sectionHeader(EduBeesPremiumTheme premium, String title) {
    return Padding(
      padding: const EdgeInsets.only(left: 4, bottom: 10),
      child: Text(title, style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.textSecondary, letterSpacing: 0.5)),
    );
  }
}

class _ChangePasswordSheet extends StatefulWidget {
  const _ChangePasswordSheet();
  @override
  State<_ChangePasswordSheet> createState() => _ChangePasswordSheetState();
}

class _ChangePasswordSheetState extends State<_ChangePasswordSheet> {
  final _currentPwController = TextEditingController();
  final _newPwController = TextEditingController();
  final _confirmPwController = TextEditingController();
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;

  @override
  void dispose() { _currentPwController.dispose(); _newPwController.dispose(); _confirmPwController.dispose(); super.dispose(); }

  Future<void> _changePassword() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _isLoading = true);
    try {
      final user = FirebaseAuth.instance.currentUser!;
      final credential = EmailAuthProvider.credential(email: user.email!, password: _currentPwController.text);
      await user.reauthenticateWithCredential(credential);
      await user.updatePassword(_newPwController.text);
      if (mounted) { Navigator.pop(context); ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Password updated successfully'), backgroundColor: AppColors.success)); }
    } on FirebaseAuthException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message ?? 'Error changing password'), backgroundColor: AppColors.error));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Change Password', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal,
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(children: [
            PremiumCard(
              animationIndex: 0,
              padding: const EdgeInsets.all(20),
              child: Column(children: [
                TextFormField(
                  controller: _currentPwController, obscureText: true, style: GoogleFonts.inter(),
                  decoration: InputDecoration(labelText: 'Current Password', labelStyle: GoogleFonts.inter(color: AppColors.textSecondary), prefixIcon: Icon(Icons.lock_outline_rounded, color: premium.deepTeal)),
                  validator: (v) => (v == null || v.isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _newPwController, obscureText: true, style: GoogleFonts.inter(),
                  decoration: InputDecoration(labelText: 'New Password', labelStyle: GoogleFonts.inter(color: AppColors.textSecondary), prefixIcon: Icon(Icons.lock_rounded, color: premium.deepTeal)),
                  validator: (v) { if (v == null || v.isEmpty) return 'Required'; if (v.length < 6) return 'Minimum 6 characters'; return null; },
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: _confirmPwController, obscureText: true, style: GoogleFonts.inter(),
                  decoration: InputDecoration(labelText: 'Confirm New Password', labelStyle: GoogleFonts.inter(color: AppColors.textSecondary), prefixIcon: Icon(Icons.lock_rounded, color: premium.deepTeal)),
                  validator: (v) => v != _newPwController.text ? 'Passwords do not match' : null,
                ),
              ]),
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _isLoading ? null : _changePassword,
                style: ElevatedButton.styleFrom(
                  backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal, elevation: 0,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                ),
                child: _isLoading
                    ? SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: premium.deepCharcoal, strokeWidth: 2))
                    : Text('Update Password', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 16)),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}
