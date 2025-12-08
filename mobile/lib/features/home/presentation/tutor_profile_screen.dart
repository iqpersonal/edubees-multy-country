import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:go_router/go_router.dart';
import 'package:talimi_mobile/core/theme/app_theme.dart';
import 'package:talimi_mobile/l10n/app_localizations.dart';

class TutorProfileScreen extends StatefulWidget {
  final String? tutorId;
  
  const TutorProfileScreen({
    super.key,
    this.tutorId,
  });

  @override
  State<TutorProfileScreen> createState() => _TutorProfileScreenState();
}

class _TutorProfileScreenState extends State<TutorProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  
  final _nameController = TextEditingController();
  final _bioController = TextEditingController();
  final _rateController = TextEditingController();
  final _subjectsController = TextEditingController();
  final _qualificationsController = TextEditingController();

  bool _isLoading = true;
  bool _isSaving = false;
  bool _isViewingOtherProfile = false;
  Map<String, dynamic>? _tutorData;

  @override
  void initState() {
    super.initState();
    _isViewingOtherProfile = widget.tutorId != null;
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    try {
      if (_isViewingOtherProfile && widget.tutorId != null) {
        // Load other tutor's profile
        final doc = await FirebaseFirestore.instance
            .collection('users')
            .doc(widget.tutorId!)
            .get();
        
        if (doc.exists) {
          setState(() {
            _tutorData = doc.data();
            _nameController.text = _tutorData?['name'] ?? 'Unknown';
            _bioController.text = _tutorData?['bio'] ?? '';
            _rateController.text = (_tutorData?['hourlyRate'] ?? 0).toString();
            _qualificationsController.text = _tutorData?['qualifications'] ?? '';
            
            final subjects = _tutorData?['subjects'];
            if (subjects is List) {
              _subjectsController.text = subjects.join(', ');
            } else if (subjects is String) {
              _subjectsController.text = subjects;
            }
          });
        }
      } else {
        // Load current user's profile
        final user = FirebaseAuth.instance.currentUser;
        if (user == null) {
          context.push('/login');
          return;
        }

        final doc = await FirebaseFirestore.instance
            .collection('users')
            .doc(user.uid)
            .get();
        if (doc.exists) {
          final data = doc.data()!;
          _nameController.text = data['name'] ?? user.displayName ?? '';
          _bioController.text = data['bio'] ?? '';
          _rateController.text = (data['hourlyRate'] ?? 0).toString();
          _qualificationsController.text = data['qualifications'] ?? '';
          
          final subjects = data['subjects'];
          if (subjects is List) {
            _subjectsController.text = subjects.join(', ');
          } else if (subjects is String) {
            _subjectsController.text = subjects;
          }
        }
      }
    } catch (e) {
      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l10n.errorLoadingProfile(e.toString())}')),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;
    
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;

    setState(() => _isSaving = true);

    try {
      final subjectsList = _subjectsController.text
          .split(',')
          .map((e) => e.trim())
          .where((e) => e.isNotEmpty)
          .toList();
      final rate = double.tryParse(_rateController.text) ?? 0;

      await FirebaseFirestore.instance
          .collection('users')
          .doc(user.uid)
          .update({
        'name': _nameController.text.trim(),
        'bio': _bioController.text.trim(),
        'hourlyRate': rate,
        'subjects': subjectsList,
        'qualifications': _qualificationsController.text.trim(),
        'updatedAt': FieldValue.serverTimestamp(),
      });

      // Update Auth Display Name
      if (user.displayName != _nameController.text.trim()) {
        await user.updateDisplayName(_nameController.text.trim());
      }

      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(l10n.profileUpdated)),
        );
        context.pop();
      }
    } catch (e) {
      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${l10n.errorLoadingProfile(e.toString())}')),
        );
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    final l10n = AppLocalizations.of(context)!;
    final isCurrentUser = !_isViewingOtherProfile;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          _isViewingOtherProfile ? 'Tutor Profile' : l10n.editProfile,
        ),
        backgroundColor: AppTheme.primaryColor,
        foregroundColor: Colors.white,
        actions: isCurrentUser
            ? [
                IconButton(
                  icon: _isSaving
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            color: Colors.white,
                            strokeWidth: 2,
                          ),
                        )
                      : const Icon(Icons.check),
                  onPressed: _isSaving ? null : _saveProfile,
                )
              ]
            : null,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Profile Header for Viewing Others
              if (_isViewingOtherProfile) ...[
                Center(
                  child: Column(
                    children: [
                      Container(
                        width: 100,
                        height: 100,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.grey[300],
                          image: _tutorData?['profileImage'] != null
                              ? DecorationImage(
                                  image: NetworkImage(_tutorData!['profileImage']),
                                  fit: BoxFit.cover,
                                )
                              : null,
                        ),
                        child: _tutorData?['profileImage'] == null
                            ? Center(
                                child: Text(
                                  _nameController.text.isNotEmpty
                                      ? _nameController.text[0].toUpperCase()
                                      : '?',
                                  style: const TextStyle(
                                    fontSize: 40,
                                    fontWeight: FontWeight.bold,
                                    color: Colors.grey,
                                  ),
                                ),
                              )
                            : null,
                      ),
                      const SizedBox(height: 16),
                      // Rating if available
                      if (_tutorData?['rating'] != null)
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Icon(Icons.star_rounded,
                                color: Colors.amber, size: 20),
                            const SizedBox(width: 4),
                            Text(
                              _tutorData!['rating'].toStringAsFixed(1),
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      const SizedBox(height: 20),
                      ElevatedButton.icon(
                        onPressed: () {
                          if (widget.tutorId != null) {
                            context.push('/book/${widget.tutorId}', extra: {
                              'tutorName': _nameController.text,
                            });
                          }
                        },
                        icon: const Icon(Icons.calendar_today),
                        label: const Text('Book a Session'),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 32),
              ],
              
              Text(l10n.basicInfo,
                  style: const TextStyle(
                      fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              
              // Name Field
              if (isCurrentUser)
                TextFormField(
                  controller: _nameController,
                  decoration: InputDecoration(
                    labelText: l10n.displayName,
                    border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12)),
                    prefixIcon: const Icon(Icons.person),
                  ),
                  validator: (v) => v!.isEmpty ? 'Name is required' : null,
                )
              else
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
                  decoration: BoxDecoration(
                    border: Border.all(color: Colors.grey[300]!),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.person, color: Colors.grey),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          _nameController.text,
                          style: const TextStyle(fontSize: 16),
                        ),
                      ),
                    ],
                  ),
                ),
              const SizedBox(height: 16),

              // Bio Field
              if (isCurrentUser)
                TextFormField(
                  controller: _bioController,
                  maxLines: 4,
                  decoration: InputDecoration(
                    labelText: l10n.bioLabel,
                    border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12)),
                    alignLabelWithHint: true,
                  ),
                )
              else
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 12, vertical: 16),
                  decoration: BoxDecoration(
                    border: Border.all(color: Colors.grey[300]!),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        l10n.bioLabel,
                        style: TextStyle(
                          fontSize: 12,
                          color: Colors.grey[600],
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        _bioController.text.isEmpty
                            ? 'No bio provided'
                            : _bioController.text,
                        style: const TextStyle(fontSize: 14),
                      ),
                    ],
                  ),
                ),
              const SizedBox(height: 24),

              Text(l10n.professionalDetails,
                  style: const TextStyle(
                      fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),

              // Subjects Field
              if (isCurrentUser)
                TextFormField(
                  controller: _subjectsController,
                  decoration: InputDecoration(
                    labelText: l10n.subjectsLabel,
                    border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12)),
                    prefixIcon: const Icon(Icons.school),
                    hintText: l10n.subjectsHint,
                  ),
                )
              else
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
                  decoration: BoxDecoration(
                    border: Border.all(color: Colors.grey[300]!),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        l10n.subjectsLabel,
                        style: TextStyle(
                          fontSize: 12,
                          color: Colors.grey[600],
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        children: _subjectsController.text
                            .split(',')
                            .map((s) => s.trim())
                            .where((s) => s.isNotEmpty)
                            .map(
                              (subject) => Container(
                                padding:
                                    const EdgeInsets.symmetric(
                                        horizontal: 10, vertical: 6),
                                decoration: BoxDecoration(
                                  color: AppTheme.primaryColor
                                      .withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  subject,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppTheme.primaryColor,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            )
                            .toList(),
                      ),
                    ],
                  ),
                ),
              const SizedBox(height: 16),

              // Rate Field
              if (isCurrentUser)
                TextFormField(
                  controller: _rateController,
                  keyboardType: TextInputType.number,
                  decoration: InputDecoration(
                    labelText: l10n.hourlyRateLabel,
                    border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12)),
                    prefixIcon: const Icon(Icons.attach_money),
                  ),
                )
              else
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
                  decoration: BoxDecoration(
                    border: Border.all(color: Colors.grey[300]!),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.attach_money, color: Colors.grey),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          '${_rateController.text} ${_tutorData?['currency'] ?? 'SAR'}/hour',
                          style: const TextStyle(fontSize: 16),
                        ),
                      ),
                    ],
                  ),
                ),
              const SizedBox(height: 16),

              // Qualifications Field
              if (isCurrentUser)
                TextFormField(
                  controller: _qualificationsController,
                  maxLines: 3,
                  decoration: InputDecoration(
                    labelText: l10n.qualificationsLabel,
                    border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12)),
                    alignLabelWithHint: true,
                  ),
                )
              else
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 12, vertical: 16),
                  decoration: BoxDecoration(
                    border: Border.all(color: Colors.grey[300]!),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        l10n.qualificationsLabel,
                        style: TextStyle(
                          fontSize: 12,
                          color: Colors.grey[600],
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        _qualificationsController.text.isEmpty
                            ? 'No qualifications provided'
                            : _qualificationsController.text,
                        style: const TextStyle(fontSize: 14),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
