import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class UsersManagementScreen extends StatefulWidget {
  const UsersManagementScreen({super.key});
  @override
  State<UsersManagementScreen> createState() => _UsersManagementScreenState();
}

class _UsersManagementScreenState extends State<UsersManagementScreen> {
  final _db = FirebaseFirestore.instance;
  final _searchController = TextEditingController();
  bool _loading = true;
  List<Map<String, dynamic>> _allUsers = [];
  List<Map<String, dynamic>> _filteredUsers = [];
  String _roleFilter = 'all';
  static const _roles = ['super-admin', 'admin', 'teacher', 'student'];

  @override
  void initState() { super.initState(); _loadUsers(); }
  @override
  void dispose() { _searchController.dispose(); super.dispose(); }

  Future<void> _loadUsers() async {
    setState(() => _loading = true);
    try {
      final snap = await _db.collection('users').get();
      _allUsers = snap.docs.map((d) => {'id': d.id, ...d.data()}).toList();
    } catch (e) { debugPrint('Error loading users: $e'); }
    _applyFilters();
    setState(() => _loading = false);
  }

  void _applyFilters() {
    final query = _searchController.text.toLowerCase();
    _filteredUsers = _allUsers.where((u) {
      final name = (u['name'] ?? '').toString().toLowerCase();
      final email = (u['email'] ?? '').toString().toLowerCase();
      final role = u['role'] ?? '';
      final matchesSearch = query.isEmpty || name.contains(query) || email.contains(query);
      final matchesRole = _roleFilter == 'all' || role == _roleFilter;
      return matchesSearch && matchesRole;
    }).toList();
  }

  Future<void> _changeRole(String userId, String newRole) async {
    await _db.collection('users').doc(userId).update({
      'role': newRole, 'updatedAt': FieldValue.serverTimestamp(),
    });
    await _loadUsers();
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Role updated to $newRole')));
  }

  int _countByRole(String role) => _allUsers.where((u) => u['role'] == role).length;

  Color _roleColor(String role) {
    switch (role) {
      case 'super-admin': return Colors.red;
      case 'admin': return Colors.purple;
      case 'teacher': return const Color(0xFF1A88A1);
      case 'student': return Colors.green;
      default: return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Users', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
        automaticallyImplyLeading: false,
        actions: [IconButton(icon: const Icon(Icons.refresh), onPressed: _loadUsers)],
      ),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : Column(children: [
              Padding(padding: const EdgeInsets.all(16), child: TextField(
                controller: _searchController, style: GoogleFonts.inter(color: premium.deepCharcoal),
                decoration: InputDecoration(hintText: 'Search users...', hintStyle: GoogleFonts.inter(),
                  prefixIcon: Icon(Icons.search, color: premium.deepTeal),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16)),
                onChanged: (_) => setState(() => _applyFilters()))),
              SizedBox(height: 36, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 16),
                children: ['all', ..._roles].map((r) {
                  final label = r == 'all' ? 'All (${_allUsers.length})' : '${r[0].toUpperCase()}${r.substring(1)} (${_countByRole(r)})';
                  return Padding(padding: const EdgeInsets.only(right: 8), child: FilterChip(
                    label: Text(label, style: GoogleFonts.inter(fontSize: 12)),
                    selected: _roleFilter == r,
                    onSelected: (_) => setState(() { _roleFilter = r; _applyFilters(); }),
                    selectedColor: premium.deepTeal.withValues(alpha: 0.2)));
                }).toList())),
              const SizedBox(height: 8),
              Expanded(child: _filteredUsers.isEmpty
                  ? Center(child: Text('No users found', style: GoogleFonts.inter(color: AppColors.textSecondary)))
                  : ListView.builder(itemCount: _filteredUsers.length, padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemBuilder: (_, i) => _buildUserCard(_filteredUsers[i], premium))),
            ]),
    );
  }

  Widget _buildUserCard(Map<String, dynamic> user, EduBeesPremiumTheme premium) {
    final id = user['id'] ?? '';
    final name = user['name'] ?? 'Unknown';
    final email = user['email'] ?? '';
    final role = user['role'] ?? 'student';
    final color = _roleColor(role);

    return Padding(padding: const EdgeInsets.only(bottom: 8), child: PremiumCard(child: ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      leading: CircleAvatar(backgroundColor: color.withValues(alpha: 0.15),
        child: Text(name.isNotEmpty ? name[0].toUpperCase() : '?',
          style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: color))),
      title: Text(name, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
      subtitle: Text(email, style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
      trailing: Row(mainAxisSize: MainAxisSize.min, children: [
        Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(premium.tileRadius)),
          child: Text(role, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: color))),
        PopupMenuButton<String>(
          icon: const Icon(Icons.more_vert, color: AppColors.textSecondary),
          onSelected: (newRole) => _changeRole(id, newRole),
          itemBuilder: (_) => _roles.map((r) => PopupMenuItem(value: r,
            child: Text(r, style: GoogleFonts.inter(color: _roleColor(r), fontWeight: FontWeight.w500)))).toList()),
      ]),
    )));
  }
}
