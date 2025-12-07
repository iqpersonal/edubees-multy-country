import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:intl/intl.dart';
import 'package:talimi_mobile/core/theme/app_theme.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:talimi_mobile/l10n/app_localizations.dart';

class TutorAvailabilityScreen extends ConsumerWidget {
  const TutorAvailabilityScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = FirebaseAuth.instance.currentUser;
    final l10n = AppLocalizations.of(context)!;
    if (user == null) return const Scaffold(body: Center(child: Text("Error: No User")));

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.myAvailability),
        backgroundColor: AppTheme.primaryColor,
        foregroundColor: Colors.white,
      ),
      body: StreamBuilder<QuerySnapshot>(
        stream: FirebaseFirestore.instance
            .collection('users')
            .doc(user.uid)
            .collection('availability')
            .where('startTime', isGreaterThan: DateTime.now().toIso8601String())
            .orderBy('startTime')
            .snapshots(),
        builder: (context, snapshot) {
          if (snapshot.hasError) {
             return Center(child: Text('Error: ${snapshot.error}'));
          }
          if (snapshot.connectionState == ConnectionState.waiting) {
             return const Center(child: CircularProgressIndicator());
          }

          final docs = snapshot.data?.docs ?? [];

          if (docs.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                   Icon(Icons.event_busy, size: 64, color: Colors.grey[300]),
                   const SizedBox(height: 16),
                   Text(
                     l10n.noUpcomingSlots,
                     style: const TextStyle(color: Colors.grey, fontSize: 16),
                   ),
                   const SizedBox(height: 8),
                   Text(
                     l10n.tapToAddSlot,
                     style: const TextStyle(color: Colors.grey, fontSize: 12),
                   ),
                ],
              ),
            );
          }

          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: docs.length,
            separatorBuilder: (_, __) => const SizedBox(height: 8),
            itemBuilder: (context, index) {
              final data = docs[index].data() as Map<String, dynamic>;
              final date = DateTime.parse(data['startTime']);
              
              return Card(
                elevation: 0,
                color: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(color: Colors.grey.shade200),
                ),
                child: ListTile(
                  leading: Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: Colors.blue.shade50,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      DateFormat('EEE', l10n.localeName).format(date).toUpperCase(),
                      style: TextStyle(fontWeight: FontWeight.bold, color: Colors.blue.shade700),
                    ),
                  ),
                  title: Text(
                    DateFormat('MMM d, y', l10n.localeName).format(date),
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  subtitle: Text(
                    "${DateFormat('h:mm a', l10n.localeName).format(date)} - ${DateFormat('h:mm a', l10n.localeName).format(DateTime.parse(data['endTime']))}",
                  ),
                  trailing: IconButton(
                    icon: const Icon(Icons.delete_outline, color: Colors.red),
                    onPressed: () async {
                      // Confirm delete
                      final confirm = await showDialog<bool>(
                        context: context,
                        builder: (ctx) => AlertDialog(
                          title: Text(l10n.deleteSlotTitle),
                          content: Text(l10n.deleteSlotContent),
                          actions: [
                            TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(l10n.cancel)),
                            TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(l10n.delete)),
                          ],
                        ),
                      );

                      if (confirm == true) {
                        await docs[index].reference.delete();
                      }
                    },
                  ),
                ),
              );
            },
          );
        },
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showAddSlotDialog(context, user.uid, l10n),
        backgroundColor: AppTheme.primaryColor,
        child: const Icon(Icons.add, color: Colors.white),
      ),
    );
  }

  Future<void> _showAddSlotDialog(BuildContext context, String uid, AppLocalizations l10n) async {
    DateTime selectedDate = DateTime.now().add(const Duration(days: 1));
    TimeOfDay selectedTime = const TimeOfDay(hour: 9, minute: 0);
    
    await showDialog(
      context: context, 
      builder: (context) => StatefulBuilder(
        builder: (context, setState) {
          return AlertDialog(
            title: Text(l10n.addAvailabilitySlot),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ListTile(
                  title: Text(l10n.date),
                  subtitle: Text(DateFormat('EEE, MMM d, y', l10n.localeName).format(selectedDate)),
                  trailing: const Icon(Icons.calendar_today),
                  onTap: () async {
                    final date = await showDatePicker(
                      context: context,
                      initialDate: selectedDate,
                      firstDate: DateTime.now(),
                      lastDate: DateTime.now().add(const Duration(days: 30)),
                    );
                    if (date != null) setState(() => selectedDate = date);
                  },
                ),
                ListTile(
                  title: Text(l10n.startTime),
                  subtitle: Text(selectedTime.format(context)),
                  trailing: const Icon(Icons.access_time),
                  onTap: () async {
                    final time = await showTimePicker(
                      context: context, 
                      initialTime: selectedTime
                    );
                    if (time != null) setState(() => selectedTime = time);
                  },
                ),
                Padding(
                  padding: const EdgeInsets.only(top: 8.0),
                  child: Text(l10n.durationFixed, style: const TextStyle(color: Colors.grey, fontSize: 12)),
                )
              ],
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(context), child: Text(l10n.cancel)),
              ElevatedButton(
                onPressed: () async {
                   final start = DateTime(
                     selectedDate.year, selectedDate.month, selectedDate.day, 
                     selectedTime.hour, selectedTime.minute
                   );
                   final end = start.add(const Duration(hours: 1));
                   
                   final slotId = "${start.toIso8601String()}_$uid";
                   
                   await FirebaseFirestore.instance.collection('users').doc(uid).collection('availability').doc(slotId).set({
                     'startTime': start.toIso8601String(),
                     'endTime': end.toIso8601String(),
                     'isBooked': false,
                     'createdAt': FieldValue.serverTimestamp(),
                   });
                   
                   if (context.mounted) Navigator.pop(context);
                }, 
                child: Text(l10n.addSlot)
              ),
            ],
          );
        }
      )
    );
  }
}
