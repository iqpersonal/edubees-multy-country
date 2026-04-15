import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../core/providers/auth_provider.dart';
import '../core/providers/home_tab_provider.dart';
import '../core/theme/premium_theme.dart';
import 'dashboard/student_dashboard_screen.dart';
import 'tutor_dashboard/tutor_dashboard_screen.dart';
import 'creator/creator_dashboard_screen.dart';
import 'tutors/browse_tutors_screen.dart';
import 'courses/browse_courses_screen.dart';
import 'profile/profile_screen.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  @override
  Widget build(BuildContext context) {
    final userAsync = ref.watch(userModelProvider);
    final currentIndex = ref.watch(homeTabIndexProvider);
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;

    return userAsync.when(
      data: (user) {
        if (user == null) {
          return Scaffold(
            body: Center(
              child: CircularProgressIndicator(color: premium.deepTeal),
            ),
          );
        }

        final isCreator = user.isCreator;
        final isTutor = user.isTutor;

        final screens = isCreator
            ? [
                const CreatorDashboardScreen(),
                const BrowseTutorsScreen(),
                const BrowseCoursesScreen(),
                const ProfileScreen(),
              ]
            : isTutor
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

        final navItems = isCreator
            ? const [
                BottomNavigationBarItem(
                    icon: Icon(Icons.dashboard_outlined),
                    activeIcon: Icon(Icons.dashboard),
                    label: 'Dashboard'),
                BottomNavigationBarItem(
                    icon: Icon(Icons.explore_outlined),
                    activeIcon: Icon(Icons.explore),
                    label: 'Discover'),
                BottomNavigationBarItem(
                    icon: Icon(Icons.menu_book_outlined),
                    activeIcon: Icon(Icons.menu_book),
                    label: 'Courses'),
                BottomNavigationBarItem(
                    icon: Icon(Icons.person_outlined),
                    activeIcon: Icon(Icons.person),
                    label: 'Profile'),
              ]
            : isTutor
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
            index: currentIndex,
            children: screens,
          ),
          bottomNavigationBar: Theme(
            data: Theme.of(context).copyWith(
              splashFactory: InkSplash.splashFactory,
            ),
            child: BottomNavigationBar(
              currentIndex: currentIndex,
              onTap: (i) => ref.read(homeTabIndexProvider.notifier).state = i,
              type: BottomNavigationBarType.fixed,
              backgroundColor: premium.deepCharcoal,
              selectedItemColor: premium.honeyGold,
              unselectedItemColor: const Color(0xFF6B7280),
              selectedLabelStyle: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600),
              unselectedLabelStyle: GoogleFonts.inter(fontSize: 12),
              elevation: 0,
              items: navItems,
            ),
          ),
        );
      },
      loading: () => Scaffold(
        body: Center(
          child: CircularProgressIndicator(color: premium.deepTeal),
        ),
      ),
      error: (e, _) => const Scaffold(
        body: Center(child: Text('Error loading profile')),
      ),
    );
  }
}
