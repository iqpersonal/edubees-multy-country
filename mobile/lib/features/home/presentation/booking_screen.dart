
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:talimi_mobile/core/theme/app_theme.dart';
import 'package:talimi_mobile/l10n/app_localizations.dart';
import 'package:talimi_mobile/features/home/data/tutor_repository.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:dio/dio.dart';

class BookingScreen extends ConsumerStatefulWidget {
  final String tutorId;
  final String tutorName; // Passed via extras or we fetch it again if needed

  const BookingScreen({
    super.key, 
    required this.tutorId,
    this.tutorName = 'Tutor', 
  });

  @override
  ConsumerState<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends ConsumerState<BookingScreen> {
  DateTime _selectedDate = DateTime.now();
  String? _selectedSlotId;
  bool _isBooking = false;

  @override
  Widget build(BuildContext context) {
    final availabilityAsync = ref.watch(tutorAvailabilityProvider(widget.tutorId));
    final l10n = AppLocalizations.of(context)!;

    return Scaffold(
      appBar: AppBar(title: Text(l10n.bookTutor(widget.tutorName))),
      body: Column(
        children: [
          // Date Picker (Simplified Horizontal or standard date picker)
          CalendarDatePicker(
            initialDate: _selectedDate,
            firstDate: DateTime.now(),
            lastDate: DateTime.now().add(const Duration(days: 30)),
            onDateChanged: (date) => setState(() => _selectedDate = date),
          ),
          
          const Divider(),
          
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Text(
              l10n.availableSlots(DateFormat('EEE, MMM d', l10n.localeName).format(_selectedDate)),
              style: Theme.of(context).textTheme.titleMedium,
            ),
          ),

          Expanded(
            child: availabilityAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, stack) => Center(child: Text('Error: $err')),
              data: (slots) {
                // Filter slots for selected date (local filtering for this MVP)
                final dailySlots = slots.where((slot) {
                  return slot.startTime.year == _selectedDate.year &&
                         slot.startTime.month == _selectedDate.month &&
                         slot.startTime.day == _selectedDate.day;
                }).toList();

                if (dailySlots.isEmpty) {
                  return Center(child: Text(l10n.noSlotsAvailable));
                }

                return GridView.builder(
                  padding: const EdgeInsets.all(16),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 3,
                    childAspectRatio: 2.5,
                    crossAxisSpacing: 10,
                    mainAxisSpacing: 10,
                  ),
                  itemCount: dailySlots.length,
                  itemBuilder: (context, index) {
                    final slot = dailySlots[index];
                    final timeStr = DateFormat('HH:mm').format(slot.startTime);
                    final isSelected = _selectedSlotId == slot.id;

                    return InkWell(
                      onTap: () => setState(() => _selectedSlotId = slot.id),
                      child: Container(
                        decoration: BoxDecoration(
                          color: isSelected ? AppTheme.primaryColor : Colors.grey[200],
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: isSelected ? AppTheme.primaryColor : Colors.grey[400]!,
                          ),
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          timeStr,
                          style: TextStyle(
                            color: isSelected ? Colors.white : Colors.black,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
      bottomNavigationBar: Padding(
        padding: const EdgeInsets.all(16.0),
        child: ElevatedButton(
          style: ElevatedButton.styleFrom(
            padding: const EdgeInsets.symmetric(vertical: 16),
            backgroundColor: AppTheme.primaryColor,
            foregroundColor: Colors.white,
          ),
          onPressed: _selectedSlotId == null || _isBooking 
              ? null 
              : _confirmBooking,
          child: _isBooking 
              ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white))
              : Text(l10n.confirmBooking),
        ),
      ),
    );
  }

  Future<void> _confirmBooking() async {
    final l10n = AppLocalizations.of(context)!;
    setState(() => _isBooking = true);
    
    try {
      final user = FirebaseAuth.instance.currentUser;
      if (user == null) throw Exception(l10n.pleaseLoginFirst);
      
      final idToken = await user.getIdToken();
      
      // Call Backend API
      final dio = Dio();
      final response = await dio.post(
        'https://us-central1-talimi-fb960.cloudfunctions.net/api/bookings/book',
        options: Options(headers: {'Authorization': 'Bearer $idToken'}),
        data: {
          'tutorId': widget.tutorId,
          'slotId': _selectedSlotId,
        },
      );
      
      if (response.statusCode == 201) {
         if (mounted) {
           ScaffoldMessenger.of(context).showSnackBar(
             SnackBar(content: Text(l10n.bookingConfirmed), backgroundColor: Colors.green),
           );
           // Pop back to home
           context.pop();
         }
      }
    } catch (e) {
      if (mounted) {
         ScaffoldMessenger.of(context).showSnackBar(
           SnackBar(content: Text('${l10n.bookingFailed}: ${e.toString()}'), backgroundColor: Colors.red),
         );
      }
    } finally {
      if (mounted) setState(() => _isBooking = false);
    }
  }
}
