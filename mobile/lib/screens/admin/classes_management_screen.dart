import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class ClassesManagementScreen extends StatefulWidget {
  const ClassesManagementScreen({super.key});
  @override
  State<ClassesManagementScreen> createState() => _ClassesManagementScreenState();
}

class _ClassesManagementScreenState extends State<ClassesManagementScreen> {
  final _db = FirebaseFirestore.instance;
  bool _loading = true;
  List<Map<String, dynamic>> _classes = [];
  String _statusFilter = 'all';
  final _searchController = TextEditingController();

  @override
  void initState() { super.initState(); _loadClasses(); }
  @override
  void dispose() { _searchController.dispose(); super.dispose(); }

  Future<void> _loadClasses() async {
    setState(() => _loading = true);
    try {
      final snap = await _db.collection('classes').get();
      _classes = snap.docs.map((d) => {'id': d.id, ...d.data()}).toList();
    } catch (e) { debugPrint('Error loading classes: $e'); }
    setState(() => _loading = false);
  }

  List<Map<String, dynamic>> get _filteredClasses {
    final query = _searchController.text.toLowerCase();
    return _classes.where((c) {
      final title = (c['title'] ?? '').toString().toLowerCase();
      final subject = (c['subject'] ?? '').toString().toLowerCase();
      final status = c['status'] ?? 'draft';
      final matchesSearch = query.isEmpty || title.contains(query) || subject.contains(query);
      final matchesStatus = _statusFilter == 'all' || status == _statusFilter;
      return matchesSearch && matchesStatus;
    }).toList();
  }

  Future<void> _deleteClass(String classId) async {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final confirm = await showDialog<bool>(context: context, builder: (_) => AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.cardRadius)),
      title: Text('Delete Class', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
      content: Text('Are you sure you want to delete this class?', style: GoogleFonts.inter()),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context, false), child: Text('Cancel', style: GoogleFonts.inter(color: AppColors.textSecondary))),
        TextButton(onPressed: () => Navigator.pop(context, true), child: Text('Delete', style: GoogleFonts.inter(color: Colors.red, fontWeight: FontWeight.w600))),
      ]));
    if (confirm == true) { await _db.collection('classes').doc(classId).delete(); await _loadClasses(); }
  }

  void _showCreateEditDialog([Map<String, dynamic>? existing]) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final isEdit = existing != null;
    final titleCtrl = TextEditingController(text: existing?['title'] ?? '');
    final descCtrl = TextEditingController(text: existing?['description'] ?? '');
    final subjectCtrl = TextEditingController(text: existing?['subject'] ?? '');
    final priceCtrl = TextEditingController(text: (existing?['price'] ?? '').toString());
    final maxStudentsCtrl = TextEditingController(text: (existing?['maxStudents'] ?? 30).toString());
    final durationCtrl = TextEditingController(text: (existing?['duration'] ?? 60).toString());
    String status = existing?['status'] ?? 'draft';
    String type = existing?['type'] ?? 'live';
    String board = existing?['board'] ?? 'CBSE';

    showDialog(context: context, builder: (_) => StatefulBuilder(builder: (ctx, setDialogState) => AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.cardRadius)),
      title: Text(isEdit ? 'Edit Class' : 'Create Class', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
      content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
        TextField(controller: titleCtrl, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Title', labelStyle: GoogleFonts.inter())),
        const SizedBox(height: 8),
        TextField(controller: descCtrl, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Description', labelStyle: GoogleFonts.inter()), maxLines: 3),
        const SizedBox(height: 8),
        TextField(controller: subjectCtrl, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Subject', labelStyle: GoogleFonts.inter())),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(initialValue: board, style: GoogleFonts.inter(color: premium.deepCharcoal),
          decoration: InputDecoration(labelText: 'Board', labelStyle: GoogleFonts.inter()),
          items: ['CBSE', 'Kerala State Board'].map((b) => DropdownMenuItem(value: b, child: Text(b))).toList(),
          onChanged: (v) => setDialogState(() => board = v!)),
        const SizedBox(height: 8),
        Row(children: [
          Expanded(child: DropdownButtonFormField<String>(initialValue: type, style: GoogleFonts.inter(color: premium.deepCharcoal),
            decoration: InputDecoration(labelText: 'Type', labelStyle: GoogleFonts.inter()),
            items: ['live', 'recorded', 'hybrid'].map((t) => DropdownMenuItem(value: t, child: Text(t))).toList(),
            onChanged: (v) => setDialogState(() => type = v!))),
          const SizedBox(width: 8),
          Expanded(child: DropdownButtonFormField<String>(initialValue: status, style: GoogleFonts.inter(color: premium.deepCharcoal),
            decoration: InputDecoration(labelText: 'Status', labelStyle: GoogleFonts.inter()),
            items: ['draft', 'scheduled', 'live', 'completed', 'cancelled'].map((s) => DropdownMenuItem(value: s, child: Text(s))).toList(),
            onChanged: (v) => setDialogState(() => status = v!))),
        ]),
        const SizedBox(height: 8),
        Row(children: [
          Expanded(child: TextField(controller: priceCtrl, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Price', labelStyle: GoogleFonts.inter()), keyboardType: TextInputType.number)),
          const SizedBox(width: 8),
          Expanded(child: TextField(controller: maxStudentsCtrl, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Max Students', labelStyle: GoogleFonts.inter()), keyboardType: TextInputType.number)),
        ]),
        const SizedBox(height: 8),
        TextField(controller: durationCtrl, style: GoogleFonts.inter(), decoration: InputDecoration(labelText: 'Duration (min)', labelStyle: GoogleFonts.inter()), keyboardType: TextInputType.number),
      ])),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: Text('Cancel', style: GoogleFonts.inter(color: AppColors.textSecondary))),
        ElevatedButton(onPressed: () async {
          final data = {
            'title': titleCtrl.text.trim(), 'description': descCtrl.text.trim(), 'subject': subjectCtrl.text.trim(),
            'board': board, 'type': type, 'status': status,
            'price': double.tryParse(priceCtrl.text) ?? 0, 'maxStudents': int.tryParse(maxStudentsCtrl.text) ?? 30,
            'duration': int.tryParse(durationCtrl.text) ?? 60, 'updatedAt': FieldValue.serverTimestamp(),
          };
          if (isEdit) { await _db.collection('classes').doc(existing['id']).update(data); }
          else { data['createdAt'] = FieldValue.serverTimestamp(); data['enrolledCount'] = 0; await _db.collection('classes').add(data); }
          if (ctx.mounted) Navigator.pop(ctx);
          await _loadClasses();
        },
          style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
          child: Text(isEdit ? 'Update' : 'Create', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700))),
      ])));
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final live = _classes.where((c) => c['status'] == 'live').length;
    final scheduled = _classes.where((c) => c['status'] == 'scheduled').length;
    final completed = _classes.where((c) => c['status'] == 'completed').length;
    final filtered = _filteredClasses;

    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Classes', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal,
        automaticallyImplyLeading: false,
        actions: [IconButton(icon: Icon(Icons.refresh, color: premium.deepTeal), onPressed: _loadClasses)]),
      floatingActionButton: FloatingActionButton(onPressed: () => _showCreateEditDialog(),
        backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal, child: const Icon(Icons.add)),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : Column(children: [
              Padding(padding: const EdgeInsets.all(16), child: Row(children: [
                _buildMiniStat('Total', _classes.length, premium.deepTeal, premium),
                const SizedBox(width: 6),
                _buildMiniStat('Live', live, Colors.red, premium),
                const SizedBox(width: 6),
                _buildMiniStat('Scheduled', scheduled, Colors.orange, premium),
                const SizedBox(width: 6),
                _buildMiniStat('Done', completed, Colors.green, premium),
              ])),
              Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: TextField(
                controller: _searchController, style: GoogleFonts.inter(color: premium.deepCharcoal),
                decoration: InputDecoration(hintText: 'Search classes...', hintStyle: GoogleFonts.inter(),
                  prefixIcon: Icon(Icons.search, color: premium.deepTeal),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16)),
                onChanged: (_) => setState(() {}))),
              const SizedBox(height: 8),
              SizedBox(height: 36, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 16),
                children: ['all', 'draft', 'scheduled', 'live', 'completed', 'cancelled'].map((s) {
                  return Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(
                    label: Text(s == 'all' ? 'All' : s[0].toUpperCase() + s.substring(1), style: GoogleFonts.inter(fontSize: 12)),
                    selected: _statusFilter == s,
                    onSelected: (_) => setState(() => _statusFilter = s),
                    selectedColor: premium.deepTeal.withValues(alpha: 0.2)));
                }).toList())),
              const SizedBox(height: 8),
              Expanded(child: RefreshIndicator(onRefresh: _loadClasses, color: premium.deepTeal,
                child: filtered.isEmpty
                    ? Center(child: Text('No classes found', style: GoogleFonts.inter(color: AppColors.textSecondary)))
                    : ListView.builder(itemCount: filtered.length, padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemBuilder: (_, i) => _buildClassCard(filtered[i], premium)))),
            ]),
    );
  }

  Widget _buildMiniStat(String label, int count, Color color, EduBeesPremiumTheme premium) {
    return Expanded(child: Container(padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
      child: Column(children: [
        Text('$count', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: color)),
        Text(label, style: GoogleFonts.inter(fontSize: 10, color: color)),
      ])));
  }

  Widget _buildClassCard(Map<String, dynamic> cls, EduBeesPremiumTheme premium) {
    final title = cls['title'] ?? 'Untitled';
    final subject = cls['subject'] ?? '';
    final status = cls['status'] ?? 'draft';
    final type = cls['type'] ?? 'live';
    final enrolled = cls['enrolledCount'] ?? 0;
    final maxStudents = cls['maxStudents'] ?? 30;

    Color statusColor;
    switch (status) {
      case 'live': statusColor = Colors.red; break;
      case 'scheduled': statusColor = Colors.orange; break;
      case 'completed': statusColor = Colors.green; break;
      case 'cancelled': statusColor = Colors.grey; break;
      default: statusColor = premium.deepTeal;
    }

    IconData typeIcon;
    switch (type) {
      case 'recorded': typeIcon = Icons.videocam; break;
      case 'hybrid': typeIcon = Icons.sync; break;
      default: typeIcon = Icons.wifi_tethering;
    }

    return Padding(padding: const EdgeInsets.only(bottom: 8), child: PremiumCard(child: ListTile(
      leading: Icon(typeIcon, color: statusColor),
      title: Text(title, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
      subtitle: Text('$subject  |  $enrolled/$maxStudents students', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
      trailing: Row(mainAxisSize: MainAxisSize.min, children: [
        Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          decoration: BoxDecoration(color: statusColor.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(8)),
          child: Text(status, style: GoogleFonts.inter(fontSize: 11, color: statusColor, fontWeight: FontWeight.w600))),
        PopupMenuButton<String>(
          onSelected: (action) {
            if (action == 'edit') _showCreateEditDialog(cls);
            if (action == 'delete') _deleteClass(cls['id']);
          },
          itemBuilder: (_) => [
            PopupMenuItem(value: 'edit', child: Text('Edit', style: GoogleFonts.inter())),
            PopupMenuItem(value: 'delete', child: Text('Delete', style: GoogleFonts.inter(color: Colors.red))),
          ]),
      ]),
    )));
  }
}
