import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:go_router/go_router.dart';
import 'package:talimi_mobile/core/theme/app_theme.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:talimi_mobile/l10n/app_localizations.dart';
import 'package:talimi_mobile/core/providers/locale_provider.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _nameController = TextEditingController(); // For Signup

  bool _isLogin = true; // Toggle between Login and Signup
  bool _isLoading = false;

  Future<void> _submit() async {
    final l10n = AppLocalizations.of(context)!;
    final email = _emailController.text.trim();
    final password = _passwordController.text.trim();
    final name = _nameController.text.trim();

    if (email.isEmpty || password.isEmpty) {
      _showError(l10n.errorEnterEmailPassword);
      return;
    }

    if (!_isLogin && name.isEmpty) {
      _showError(l10n.errorEnterName);
      return;
    }

    setState(() => _isLoading = true);

    try {
      UserCredential userCredential;
      
      if (_isLogin) {
        // LOGIN
        userCredential = await FirebaseAuth.instance.signInWithEmailAndPassword(
          email: email,
          password: password,
        );
      } else {
        // SIGNUP
        userCredential = await FirebaseAuth.instance.createUserWithEmailAndPassword(
          email: email,
          password: password,
        );

        // Update Display Name
        if (userCredential.user != null) {
          await userCredential.user!.updateDisplayName(name);

          // Create User Profile in Firestore
          await FirebaseFirestore.instance.collection('users').doc(userCredential.user!.uid).set({
            'uid': userCredential.user!.uid,
            'name': name,
            'email': email,
            'role': 'student', // Default role for mobile app users
            'createdAt': FieldValue.serverTimestamp(),
          });
        }
      }

      // Check Role and Redirect
      if (userCredential.user != null && mounted) {
        final userDoc = await FirebaseFirestore.instance
            .collection('users')
            .doc(userCredential.user!.uid)
            .get();
            
        final role = userDoc.data()?['role'] ?? 'student';
        
        if (mounted) {
          if (role == 'tutor') {
             context.go('/tutor-home');
          } else {
             context.go('/home');
          }
        }
      }

    } on FirebaseAuthException catch (e) {
      setState(() => _isLoading = false);
      String msg = e.message ?? "Authentication Failed";
      if (e.code == 'user-not-found') msg = "No user found for that email.";
      if (e.code == 'wrong-password') msg = "Wrong password provided.";
      if (e.code == 'email-already-in-use') msg = "The account already exists for that email.";
      _showError(msg);
    } catch (e) {
      setState(() => _isLoading = false);
      _showError("${l10n.errorAuthFailed}: $e");
    }
  }

  // Quick convenient testing method
  Future<void> _signInAsGuest() async {
    setState(() => _isLoading = true);
    try {
      await FirebaseAuth.instance.signInAnonymously();
      if (mounted) {
        context.go('/home');
      }
    } catch (e) {
      _showError(e.toString());
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _showError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.red),
    );
  }

  @override
  Widget build(BuildContext context) {
    // Keep clean UI
    final l10n = AppLocalizations.of(context)!;
    
    // Keep clean UI
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Align(
                  alignment: Alignment.topRight,
                  child: IconButton(
                    icon: const Icon(Icons.language, color: AppTheme.primaryColor),
                    onPressed: () => ref.read(localeNotifierProvider.notifier).toggle(),
                  ),
                ),
                Image.asset('assets/images/logo.png', width: 100, height: 100),
                const SizedBox(height: 24),
                Text(
                  _isLogin ? l10n.welcomeBackTitle : l10n.createAccount,
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                ),
                const SizedBox(height: 8),
                Text(
                  _isLogin ? l10n.loginSubtitle : l10n.signupSubtitle,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: AppTheme.textSecondary),
                ),
                const SizedBox(height: 32),

                if (!_isLogin) ...[
                  TextField(
                    controller: _nameController,
                    decoration: InputDecoration(
                      labelText: l10n.fullName,
                      prefixIcon: const Icon(Icons.person),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                  const SizedBox(height: 16),
                ],

                TextField(
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  decoration: InputDecoration(
                    labelText: l10n.email,
                    prefixIcon: const Icon(Icons.email),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: _passwordController,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: l10n.password,
                    prefixIcon: const Icon(Icons.lock),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(height: 24),

                ElevatedButton(
                  onPressed: _isLoading ? null : _submit,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: _isLoading
                      ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : Text(_isLogin ? l10n.login : l10n.signUp, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                ),

                const SizedBox(height: 16),
                TextButton(
                  onPressed: () {
                    setState(() {
                      _isLogin = !_isLogin;
                      _emailController.clear();
                      _passwordController.clear();
                      _nameController.clear();
                    });
                  },
                  child: Text(_isLogin ? l10n.toggleToRegister : l10n.toggleToLogin),
                ),

                const SizedBox(height: 8),
                if (_isLogin)
                  TextButton.icon(
                    onPressed: _isLoading ? null : _signInAsGuest,
                    icon: const Icon(Icons.person_outline, size: 18),
                    label: Text(l10n.continueGuest),
                    style: TextButton.styleFrom(foregroundColor: Colors.grey),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
