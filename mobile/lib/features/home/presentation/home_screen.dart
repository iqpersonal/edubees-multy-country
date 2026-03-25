import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:talimi_mobile/features/home/data/tutor_repository.dart';
import 'package:talimi_mobile/core/theme/app_theme.dart';
import 'package:talimi_mobile/core/widgets/skeleton_loader.dart';
import 'package:go_router/go_router.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import 'package:talimi_mobile/l10n/app_localizations.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  int _selectedIndex = 0;

  @override
  Widget build(BuildContext context) {
    final user = FirebaseAuth.instance.currentUser;
    final l10n = AppLocalizations.of(context)!;
    
    final List<Widget> pages = [
      _buildTutorList(ref, context),
      _buildSearchTab(),
      _buildBookingsTab(user, context),
      _buildProfileTab(user, context),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Talimi'),
        backgroundColor: Colors.white,
        elevation: 0,
        titleTextStyle: const TextStyle(color: Colors.black, fontWeight: FontWeight.bold, fontSize: 20),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_outlined, color: Colors.black), 
            onPressed: () {}
          ),
        ],
      ),
      body: IndexedStack(index: _selectedIndex, children: pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) {
          setState(() {
            _selectedIndex = index;
          });
        },
        destinations: [
          NavigationDestination(icon: const Icon(Icons.home_outlined), selectedIcon: const Icon(Icons.home), label: l10n.navHome),
          NavigationDestination(icon: const Icon(Icons.search), label: l10n.navSearch),
          NavigationDestination(icon: const Icon(Icons.calendar_today_outlined), selectedIcon: const Icon(Icons.calendar_today), label: l10n.navBookings),
          NavigationDestination(icon: const Icon(Icons.person_outline), selectedIcon: const Icon(Icons.person), label: l10n.navProfile),
        ],
      ),
    );
  }

  Widget _buildTutorList(WidgetRef ref, BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final tutorsAsync = ref.watch(tutorListProvider);

    return tutorsAsync.when(
      loading: () => const ListSkeleton(count: 8),
      error: (err, stack) => Center(child: Text('Error: $err')),
      data: (tutors) {
        if (tutors.isEmpty) {
           return Center(child: Text(l10n.noTutorsFound));
        }

        return ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: tutors.length,
          itemBuilder: (context, index) {
            final tutor = tutors[index];
            return Card(
              clipBehavior: Clip.antiAlias,
              margin: const EdgeInsets.only(bottom: 16),
              elevation: 0,
              color: Colors.white,
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: BorderSide(color: Colors.grey.shade200)
              ),
              child: InkWell(
                onTap: () {
                   context.push('/book/${tutor.id}', extra: {'tutorName': tutor.name});
                },
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 30,
                        backgroundColor: Colors.grey.shade100,
                        backgroundImage: tutor.imageUrl.isNotEmpty ? NetworkImage(tutor.imageUrl) : null,
                        child: tutor.imageUrl.isEmpty ? Text(tutor.name[0], style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.black)) : null,
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              tutor.name,
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              tutor.subjects.join(' • '),
                              style: TextStyle(color: Colors.grey[600], fontSize: 13),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                const Icon(Icons.star, color: Colors.amber, size: 16),
                                const SizedBox(width: 4),
                                Text(
                                  tutor.rating > 0 ? tutor.rating.toString() : "New",
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                                ),
                                const Spacer(),
                                Text(
                                  '${tutor.hourlyRate.toInt()} SAR/hr',
                                  style: const TextStyle(
                                    color: AppTheme.primaryColor,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _buildSearchTab() {
    final l10n = AppLocalizations.of(context)!;
    return Center(
      child: Column(
         mainAxisAlignment: MainAxisAlignment.center, 
         children: [
           Icon(Icons.search, size: 64, color: Colors.grey[300]),
           const SizedBox(height: 16),
           Text(l10n.searchComingSoon, style: const TextStyle(fontSize: 16, color: Colors.grey)),
         ]
      )
    );
  }

  Widget _buildBookingsTab(User? user, BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    if (user == null) return Center(child: Text(l10n.pleaseSignIn));

    return StreamBuilder<QuerySnapshot>(
      stream: FirebaseFirestore.instance
          .collection('bookings')
          .where('studentId', isEqualTo: user.uid)
          .where('status', isEqualTo: 'confirmed')
          .orderBy('startTime', descending: false)
          .snapshots(),
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          if (snapshot.error.toString().contains('failed-precondition')) {
             return Padding(
               padding: const EdgeInsets.all(20),
               child: Column(
                 mainAxisAlignment: MainAxisAlignment.center,
                 children: [
                   const Icon(Icons.warning, color: Colors.orange, size: 40),
                   const SizedBox(height: 10),
                   const Text("Database Index Required", style: TextStyle(fontWeight: FontWeight.bold)),
                   const Text("Please check the Firestore console to create the index for 'bookings' (studentId + status + startTime).", textAlign: TextAlign.center),
                   const SizedBox(height: 10),
                   SelectableText(snapshot.error.toString(), style: const TextStyle(fontSize: 10, color: Colors.grey)),
                 ],
               ),
             );
          }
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
                 Icon(Icons.calendar_today_outlined, size: 64, color: Colors.grey[300]),
                 const SizedBox(height: 16),
                 Text(l10n.noUpcomingClasses, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.grey)),
                 const SizedBox(height: 8),
                 ElevatedButton(
                   onPressed: () {
                     // Go to Home Tab
                     setState(() => _selectedIndex = 0);
                   },
                   child: Text(l10n.findTutor)
                 )
              ],
            ),
          );
        }

        return ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: docs.length,
          itemBuilder: (context, index) {
            final data = docs[index].data() as Map<String, dynamic>;
            final date = DateTime.parse(data['startTime']);
            final bookingId = docs[index].id;

            return Card(
              margin: const EdgeInsets.only(bottom: 12),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.blue.shade50,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            DateFormat('MMM d, h:mm a').format(date),
                            style: TextStyle(fontWeight: FontWeight.bold, color: Colors.blue.shade700, fontSize: 12),
                          ),
                        ),
                        const Spacer(),
                        Chip(label: Text(l10n.confirmed, style: const TextStyle(fontSize: 10)), backgroundColor: Colors.greenAccent, visualDensity: VisualDensity.compact, padding: EdgeInsets.zero)
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(data['subject'] ?? 'Session', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                    Text("Tutor: ${data['tutorName'] ?? 'Unknown'}", style: const TextStyle(color: Colors.grey)),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: () => context.push('/class/$bookingId'),
                        child: Text(l10n.joinClass),
                      ),
                    )
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _buildProfileTab(User? user, BuildContext context) {
    if (user == null) return const SizedBox.shrink();
    final l10n = AppLocalizations.of(context)!;

    return Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          const SizedBox(height: 20),
          CircleAvatar(
            radius: 50,
            backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
            child: Text(
              user.displayName != null && user.displayName!.isNotEmpty ? user.displayName![0].toUpperCase() : "S",
              style: const TextStyle(fontSize: 40, fontWeight: FontWeight.bold, color: AppTheme.primaryColor),
            ),
          ),
          const SizedBox(height: 16),
          Text(user.displayName ?? l10n.student, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
          Text(user.email ?? "", style: const TextStyle(color: Colors.grey)),
          const SizedBox(height: 32),
          
          ListTile(
            leading: const Icon(Icons.settings_outlined),
            title: Text(l10n.settings),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {},
          ),
          ListTile(
            leading: const Icon(Icons.help_outline),
            title: Text(l10n.helpSupport),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {},
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.logout, color: Colors.red),
            title: Text(l10n.signOut, style: const TextStyle(color: Colors.red)),
            onTap: () async {
              await FirebaseAuth.instance.signOut();
              if (context.mounted) context.go('/login');
            },
          ),
        ],
      ),
    );
  }
}
