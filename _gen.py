import os

base = r"c:\Users\iqbal\.gemini\antigravity\scratch\edubees\mobile\lib"

# ============================================================
# Full HomeScreen with admin layout restored + logout everywhere
# ============================================================
home_screen = r"""import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/providers/auth_provider.dart';
import '../core/theme/app_colors.dart';
import 'admin/admin_dashboard_screen.dart';
import 'admin/users_management_screen.dart';
import 'admin/teachers_management_screen.dart';
import 'admin/classes_management_screen.dart';
import 'admin/bookings_management_screen.dart';
import 'admin/payouts_management_screen.dart';
import 'admin/admin_settings_screen.dart';
import 'dashboard/student_dashboard_screen.dart';
import 'tutor_dashboard/tutor_dashboard_screen.dart';
import 'tutors/browse_tutors_screen.dart';
import 'courses/browse_courses_screen.dart';
import 'profile/profile_screen.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  int _currentIndex = 0;

  @override
  Widget build(BuildContext context) {
    final userAsync = ref.watch(userModelProvider);

    return userAsync.when(
      data: (user) {
        if (user == null) {
          return const Scaffold(
            body: Center(child: CircularProgressIndicator()),
          );
        }

        if (user.isAdmin) {
          return _buildAdminLayout(context);
        }

        final isTutor = user.isTutor;
        final screens = isTutor
            ? [
                const TutorDashboardScreen(),
                const BrowseTutorsScreen(),
                const BrowseCoursesScreen(),
                const ProfileScreen(),
              ]
            : [
                const StudentDashboardScreen(),
                const BrowseTutorsScreen(),
                const BrowseCoursesScreen(),
                const ProfileScreen(),
              ];

        final navItems = isTutor
            ? const [
                BottomNavigationBarItem(
                    icon: Icon(Icons.dashboard_outlined),
                    activeIcon: Icon(Icons.dashboard),
                    label: 'Dashboard'),
                BottomNavigationBarItem(
                    icon: Icon(Icons.people_outlined),
                    activeIcon: Icon(Icons.people),
                    label: 'Tutors'),
                BottomNavigationBarItem(
                    icon: Icon(Icons.menu_book_outlined),
                    activeIcon: Icon(Icons.menu_book),
                    label: 'Courses'),
                BottomNavigationBarItem(
                    icon: Icon(Icons.person_outlined),
                    activeIcon: Icon(Icons.person),
                    label: 'Profile'),
              ]
            : const [
                BottomNavigationBarItem(
                    icon: Icon(Icons.home_outlined),
                    activeIcon: Icon(Icons.home),
                    label: 'Home'),
                BottomNavigationBarItem(
                    icon: Icon(Icons.school_outlined),
                    activeIcon: Icon(Icons.school),
                    label: 'Tutors'),
                BottomNavigationBarItem(
                    icon: Icon(Icons.menu_book_outlined),
                    activeIcon: Icon(Icons.menu_book),
                    label: 'Courses'),
                BottomNavigationBarItem(
                    icon: Icon(Icons.person_outlined),
                    activeIcon: Icon(Icons.person),
                    label: 'Profile'),
              ];

        return Scaffold(
          body: IndexedStack(
            index: _currentIndex,
            children: screens,
          ),
          bottomNavigationBar: BottomNavigationBar(
            currentIndex: _currentIndex,
            onTap: (i) => setState(() => _currentIndex = i),
            type: BottomNavigationBarType.fixed,
            selectedItemColor: AppColors.primary,
            unselectedItemColor: AppColors.textSecondary,
            items: navItems,
          ),
        );
      },
      loading: () => const Scaffold(
        body: Center(
          child: CircularProgressIndicator(color: AppColors.primary),
        ),
      ),
      error: (e, _) => Scaffold(
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 48, color: AppColors.error),
              const SizedBox(height: 16),
              const Text('Error loading profile'),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => ref.invalidate(userModelProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildAdminLayout(BuildContext context) {
    final adminScreens = [
      const AdminDashboardScreen(),
      const UsersManagementScreen(),
      const TeachersManagementScreen(),
      const ClassesManagementScreen(),
      const BookingsManagementScreen(),
      const PayoutsManagementScreen(),
      const AdminSettingsScreen(),
    ];

    final adminLabels = [
      (Icons.dashboard, 'Dashboard'),
      (Icons.people, 'Users'),
      (Icons.school, 'Teachers'),
      (Icons.class_, 'Classes'),
      (Icons.book_online, 'Bookings'),
      (Icons.payments, 'Payouts'),
      (Icons.settings, 'Settings'),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Text(adminLabels[_currentIndex < adminLabels.length ? _currentIndex : 0].$2),
        backgroundColor: Colors.white,
        foregroundColor: AppColors.textPrimary,
        elevation: 0,
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_outlined),
            onPressed: () => context.push('/notifications'),
          ),
          PopupMenuButton<String>(
            icon: const Icon(Icons.more_vert),
            onSelected: (value) {
              if (value == 'settings') {
                context.push('/settings');
              } else if (value == 'logout') {
                _confirmLogout();
              }
            },
            itemBuilder: (context) => [
              const PopupMenuItem(value: 'settings', child: ListTile(leading: Icon(Icons.settings_outlined), title: Text('App Settings'), dense: true, contentPadding: EdgeInsets.zero)),
              const PopupMenuItem(value: 'logout', child: ListTile(leading: Icon(Icons.logout, color: AppColors.error), title: Text('Sign Out', style: TextStyle(color: AppColors.error)), dense: true, contentPadding: EdgeInsets.zero)),
            ],
          ),
        ],
      ),
      drawer: Drawer(
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            DrawerHeader(
              decoration: const BoxDecoration(color: AppColors.primary),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  const CircleAvatar(
                    backgroundColor: Colors.white,
                    child: Icon(Icons.admin_panel_settings, color: AppColors.primary),
                  ),
                  const SizedBox(height: 8),
                  const Text('Admin Panel', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold)),
                  Text('EduBees', style: TextStyle(color: Colors.white.withValues(alpha: 0.8))),
                ],
              ),
            ),
            ...List.generate(adminLabels.length, (i) {
              final item = adminLabels[i];
              return ListTile(
                leading: Icon(item.$1, color: _currentIndex == i ? AppColors.primary : null),
                title: Text(item.$2),
                selected: _currentIndex == i,
                selectedColor: AppColors.primary,
                onTap: () {
                  setState(() => _currentIndex = i);
                  Navigator.pop(context);
                },
              );
            }),
            const Divider(),
            ListTile(
              leading: const Icon(Icons.logout, color: AppColors.error),
              title: const Text('Sign Out', style: TextStyle(color: AppColors.error)),
              onTap: _confirmLogout,
            ),
          ],
        ),
      ),
      body: adminScreens[_currentIndex < adminScreens.length ? _currentIndex : 0],
    );
  }

  void _confirmLogout() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Sign Out'),
        content: const Text('Are you sure you want to sign out?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              ref.read(authActionsProvider.notifier).signOut();
            },
            child: const Text('Sign Out', style: TextStyle(color: AppColors.error)),
          ),
        ],
      ),
    );
  }
}
"""

path = os.path.join(base, "screens", "home_screen.dart")
with open(path, "w", encoding="utf-8") as f:
    f.write(home_screen.strip() + "\n")
print("OK: home_screen.dart")