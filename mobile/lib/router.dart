import 'package:go_router/go_router.dart';
import 'package:talimi_mobile/features/auth/login_screen.dart';
import 'package:talimi_mobile/features/home/presentation/home_screen.dart';
import 'package:talimi_mobile/features/home/presentation/tutor_home_screen.dart';
import 'package:talimi_mobile/features/landing/landing_screen.dart';
import 'package:talimi_mobile/screens/join_class_screen.dart';
import 'package:talimi_mobile/features/home/presentation/booking_screen.dart';
import 'package:talimi_mobile/features/home/presentation/tutor_availability_screen.dart';
import 'package:talimi_mobile/features/home/presentation/tutor_profile_screen.dart';
import 'package:talimi_mobile/features/courses/presentation/course_details_screen.dart';
import 'package:talimi_mobile/features/courses/presentation/create_course_screen.dart';
import 'package:talimi_mobile/features/courses/presentation/courses_list_screen.dart';
import 'package:talimi_mobile/features/tutors/public_tutors_list_screen.dart';
import 'package:talimi_mobile/features/payments/presentation/earnings_screen.dart';

final goRouter = GoRouter(
  initialLocation: '/',
  routes: [
    GoRoute(
      path: '/',
      builder: (context, state) => const LandingScreen(),
    ),
    GoRoute(
      path: '/login',
      builder: (context, state) => const LoginScreen(),
    ),
    GoRoute(
      path: '/home',
      builder: (context, state) => const HomeScreen(),
    ),
    GoRoute(
      path: '/tutor-home',
      builder: (context, state) => const TutorHomeScreen(),
    ),
    GoRoute(
      path: '/tutor-availability',
      builder: (context, state) => const TutorAvailabilityScreen(),
    ),
    GoRoute(
      path: '/tutor-profile',
      builder: (context, state) => const TutorProfileScreen(),
    ),
    GoRoute(
      path: '/class/:bookingId',
      builder: (context, state) {
        final bookingId = state.pathParameters['bookingId']!;
        return JoinClassScreen(bookingId: bookingId);
      },
    ),
    GoRoute(
      path: '/book/:tutorId',
      builder: (context, state) {
        final tutorId = state.pathParameters['tutorId']!;
        final extra = state.extra as Map<String, dynamic>? ?? {};
        return BookingScreen(tutorId: tutorId, tutorName: extra['tutorName'] ?? 'Tutor');
      },
    ),
    GoRoute(
      path: '/course/:courseId',
      builder: (context, state) {
        final courseId = state.pathParameters['courseId']!;
        return CourseDetailsScreen(courseId: courseId);
      },
    ),
    GoRoute(
      path: '/create-course',
      builder: (context, state) => const CreateCourseScreen(),
    ),
    GoRoute(
      path: '/courses',
      builder: (context, state) => const CoursesListScreen(),
    ),
    GoRoute(
      path: '/tutors',
      builder: (context, state) => const PublicTutorsListScreen(),
    ),
    GoRoute(
      path: '/tutor/:tutorId',
      builder: (context, state) {
        final tutorId = state.pathParameters['tutorId']!;
        return TutorProfileScreen(tutorId: tutorId);
      },
    ),
    GoRoute(
      path: '/earnings',
      builder: (context, state) => const EarningsScreen(),
    ),
  ],
);
