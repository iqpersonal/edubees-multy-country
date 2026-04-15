import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class TeachersManagementScreen extends StatefulWidget {
  const TeachersManagementScreen({super.key});
  @override
  State<TeachersManagementScreen> createState() => _TeachersManagementScreenState();
}

class _TeachersManagementScreenState extends State<TeachersManagementScreen>
    with SingleTickerProviderStateMixin {
  final _db = FirebaseFirestore.instance;
  late TabController _tabController;
  bool _loading = true;
  List<Map<String, dynamic>> _teachers = [];
  List<Map<String, dynamic>> _applications = [];
  String _statusFilter = 'all';
  final _searchController = TextEditingController();

  @override
  void initState() { super.initState(); _tabController = TabController(length: 2, vsync: this); _loadData(); }
  @override
  void dispose() { _tabController.dispose(); _searchController.dispose(); super.dispose(); }

  Future<void> _loadData() async {
    setState(() => _loading = true);
    try {
      final usersSnap = await _db.collection('users').where('role', whereIn: ['teacher', 'tutor']).get();
      _teachers = usersSnap.docs.map((d) => {'id': d.id, ...d.data()}).toList();
      final appsSnap = await _db.collection('teacher_applications').get();
      _applications = appsSnap.docs.map((d) => {'id': d.id, ...d.data()}).toList();
    } catch (e) { debugPrint('Error loading teachers: $e'); }
    setState(() => _loading = false);
  }

  List<Map<String, dynamic>> get _filteredTeachers {
    final query = _searchController.text.toLowerCase();
    return _teachers.where((t) {
      final name = (t['name'] ?? '').toString().toLowerCase();
      final email = (t['email'] ?? '').toString().toLowerCase();
      final status = t['verificationStatus'] ?? 'pending';
      final matchesSearch = query.isEmpty || name.contains(query) || email.contains(query);
      final matchesStatus = _statusFilter == 'all' || status == _statusFilter;
      return matchesSearch && matchesStatus;
    }).toList();
  }

  Future<void> _verifyTeacher(String teacherId) async {
    await _db.collection('users').doc(teacherId).update({
      'verified': true, 'verificationStatus': 'verified', 'updatedAt': FieldValue.serverTimestamp(),
    });
    await _loadData();
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Teacher verified')));
  }

  Future<void> _rejectTeacher(String teacherId) async {
    await _db.collection('users').doc(teacherId).update({
      'verified': false, 'verificationStatus': 'rejected', 'updatedAt': FieldValue.serverTimestamp(),
    });
    await _loadData();
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Teacher rejected')));
  }

  Future<void> _approveApplication(Map<String, dynamic> app) async {
    final userId = app['userId'] ?? '';
    if (userId.isEmpty) return;
    await _db.collection('users').doc(userId).update({
      'role': 'teacher', 'verified': true, 'verificationStatus': 'verified',
      'subjects': app['selectedSubjects'] ?? [], 'curriculums': app['selectedCurriculums'] ?? [],
      'education': app['education'] ?? '', 'yearsOfExperience': app['yearsOfExperience'] ?? 0,
      'updatedAt': FieldValue.serverTimestamp(),
    });
    await _db.collection('teacher_applications').doc(app['id']).update({'status': 'approved'});
    await _loadData();
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Application approved')));
  }

  Future<void> _rejectApplication(String appId) async {
    await _db.collection('teacher_applications').doc(appId).update({'status': 'rejected'});
    await _loadData();
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Application rejected')));
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final verified = _teachers.where((t) => t['verificationStatus'] == 'verified').length;
    final pending = _teachers.where((t) => (t['verificationStatus'] ?? 'pending') == 'pending').length;
    final pendingApps = _applications.where((a) => a['status'] == 'pending').length;

    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Teachers', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
        automaticallyImplyLeading: false,
        bottom: TabBar(controller: _tabController,
          indicatorColor: premium.honeyGold, labelColor: Colors.white, unselectedLabelColor: Colors.white60,
          labelStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600),
          tabs: [
            Tab(text: 'Teachers (${_teachers.length})'),
            Tab(text: 'Applications ($pendingApps)'),
          ]),
        actions: [IconButton(icon: const Icon(Icons.refresh), onPressed: _loadData)],
      ),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : TabBarView(controller: _tabController, children: [
              _buildTeachersTab(verified, pending, premium),
              _buildApplicationsTab(premium),
            ]),
    );
  }

  Widget _buildTeachersTab(int verified, int pending, EduBeesPremiumTheme premium) {
    final teachers = _filteredTeachers;
    return Column(children: [
      Padding(padding: const EdgeInsets.all(16), child: Row(children: [
        _buildMiniStat('Total', _teachers.length, premium.deepTeal, premium),
        const SizedBox(width: 8),
        _buildMiniStat('Verified', verified, Colors.green, premium),
        const SizedBox(width: 8),
        _buildMiniStat('Pending', pending, Colors.orange, premium),
      ])),
      Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: TextField(
        controller: _searchController, style: GoogleFonts.inter(color: premium.deepCharcoal),
        decoration: InputDecoration(hintText: 'Search teachers...', hintStyle: GoogleFonts.inter(),
          prefixIcon: Icon(Icons.search, color: premium.deepTeal),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
          contentPadding: const EdgeInsets.symmetric(horizontal: 16)),
        onChanged: (_) => setState(() {}))),
      const SizedBox(height: 8),
      SizedBox(height: 36, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 16),
        children: ['all', 'verified', 'pending', 'rejected'].map((s) {
          return Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(
            label: Text(s == 'all' ? 'All' : s[0].toUpperCase() + s.substring(1), style: GoogleFonts.inter(fontSize: 12)),
            selected: _statusFilter == s,
            onSelected: (_) => setState(() => _statusFilter = s),
            selectedColor: premium.deepTeal.withValues(alpha: 0.2)));
        }).toList())),
      const SizedBox(height: 8),
      Expanded(child: teachers.isEmpty
          ? Center(child: Text('No teachers found', style: GoogleFonts.inter(color: AppColors.textSecondary)))
          : ListView.builder(itemCount: teachers.length, padding: const EdgeInsets.symmetric(horizontal: 16),
              itemBuilder: (_, i) => _buildTeacherCard(teachers[i], premium))),
    ]);
  }

  Widget _buildMiniStat(String label, int count, Color color, EduBeesPremiumTheme premium) {
    return Expanded(child: Container(padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
      child: Column(children: [
        Text('$count', style: GoogleFonts.plusJakartaSans(fontSize: 20, fontWeight: FontWeight.w700, color: color)),
        Text(label, style: GoogleFonts.inter(fontSize: 11, color: color)),
      ])));
  }

  Widget _buildTeacherCard(Map<String, dynamic> teacher, EduBeesPremiumTheme premium) {
    final name = teacher['name'] ?? 'Unknown';
    final email = teacher['email'] ?? '';
    final status = teacher['verificationStatus'] ?? 'pending';
    final subjects = List<String>.from(teacher['subjects'] ?? []);
    final experience = teacher['yearsOfExperience'] ?? 0;
    final id = teacher['id'] ?? '';

    Color statusColor;
    switch (status) {
      case 'verified': statusColor = Colors.green; break;
      case 'rejected': statusColor = Colors.red; break;
      default: statusColor = Colors.orange;
    }

    return Padding(padding: const EdgeInsets.only(bottom: 8), child: PremiumCard(child: Padding(
      padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          CircleAvatar(backgroundColor: premium.deepTeal.withValues(alpha: 0.1),
            child: Text(name.isNotEmpty ? name[0].toUpperCase() : '?',
              style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepTeal))),
          const SizedBox(width: 12),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(name, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
            Text(email, style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
          ])),
          Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(color: statusColor.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(premium.tileRadius)),
            child: Text(status, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: statusColor))),
        ]),
        if (subjects.isNotEmpty) ...[
          const SizedBox(height: 8),
          Wrap(spacing: 4, children: subjects.take(3).map((s) => Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            decoration: BoxDecoration(color: premium.deepTeal.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
            child: Text(s, style: GoogleFonts.inter(fontSize: 11, color: premium.deepTeal)),
          )).toList()),
        ],
        if (experience > 0)
          Padding(padding: const EdgeInsets.only(top: 4),
            child: Text('$experience years experience', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary))),
        if (status == 'pending') ...[
          const SizedBox(height: 8),
          Row(mainAxisAlignment: MainAxisAlignment.end, children: [
            TextButton(onPressed: () => _rejectTeacher(id),
              child: Text('Reject', style: GoogleFonts.inter(color: Colors.red, fontWeight: FontWeight.w600))),
            const SizedBox(width: 8),
            ElevatedButton(onPressed: () => _verifyTeacher(id),
              style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
              child: Text('Verify', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700))),
          ]),
        ],
      ]))));
  }

  Widget _buildApplicationsTab(EduBeesPremiumTheme premium) {
    final pendingApps = _applications.where((a) => a['status'] == 'pending').toList();
    if (pendingApps.isEmpty) {
      return Center(child: Text('No pending applications', style: GoogleFonts.inter(color: AppColors.textSecondary)));
    }
    return ListView.builder(itemCount: pendingApps.length, padding: const EdgeInsets.all(16),
      itemBuilder: (_, i) {
        final app = pendingApps[i];
        final name = app['fullName'] ?? 'Unknown';
        final email = app['email'] ?? '';
        final education = app['education'] ?? '';
        final subjects = List<String>.from(app['selectedSubjects'] ?? []);
        return Padding(padding: const EdgeInsets.only(bottom: 8), child: PremiumCard(child: Padding(
          padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(name, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, fontSize: 16, color: premium.deepCharcoal)),
            Text(email, style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 13)),
            if (education.isNotEmpty) Text('Education: $education', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
            if (subjects.isNotEmpty)
              Wrap(spacing: 4, children: subjects.map((s) => Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(color: premium.deepTeal.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
                child: Text(s, style: GoogleFonts.inter(fontSize: 11, color: premium.deepTeal)),
              )).toList()),
            const SizedBox(height: 8),
            Row(mainAxisAlignment: MainAxisAlignment.end, children: [
              TextButton(onPressed: () => _rejectApplication(app['id']),
                child: Text('Reject', style: GoogleFonts.inter(color: Colors.red, fontWeight: FontWeight.w600))),
              const SizedBox(width: 8),
              ElevatedButton(onPressed: () => _approveApplication(app),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
                child: Text('Approve', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700))),
            ]),
          ]))));
      });
  }
}
