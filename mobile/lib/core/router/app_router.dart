import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../providers/settings_provider.dart';
import '../../screens/splash_screen.dart';
import '../../screens/onboarding/onboarding_screen.dart';
import '../../screens/discover/discover_screen.dart';
import '../../screens/auth/login_screen.dart';
import '../../screens/auth/signup_screen.dart';
import '../../screens/auth/forgot_password_screen.dart';
import '../../screens/home_screen.dart';
import '../../screens/settings/settings_screen.dart';
import '../../screens/notifications/notifications_screen.dart';
import '../../screens/tutors/tutor_detail_screen.dart';
import '../../screens/courses/course_detail_screen.dart';
import '../../screens/payment/payment_screen.dart';
import '../../screens/classroom/classroom_screen.dart';
import '../../screens/ai/ai_helper_screen.dart';
import '../../screens/ai/ai_quiz_screen.dart';
import '../../screens/creator/creator_onboarding_screen.dart';
import '../../screens/community/community_list_screen.dart';
import '../../screens/community/community_feed_screen.dart';
import '../../screens/community/room_screen.dart';
import '../../screens/chat/chat_screen.dart';
import '../../screens/workshop/workshop_list_screen.dart';
import '../../screens/workshop/workshop_detail_screen.dart';
import '../../screens/workshop/create_workshop_screen.dart';
import '../../screens/workshop/workshop_live_screen.dart';
import '../../screens/membership/membership_screen.dart';
import '../../screens/membership/membership_plans_screen.dart';
import '../../screens/products/product_list_screen.dart';
import '../../screens/products/product_detail_screen.dart';
import '../theme/app_colors.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authStateProvider);
  final settings = ref.watch(settingsProvider);

  return GoRouter(
    initialLocation: '/',
    debugLogDiagnostics: true,
    redirect: (context, state) {
      final isLoading = authState.isLoading;
      final user = authState.valueOrNull;
      final isLoggedIn = user != null;
      final hasSeenOnboarding = settings.hasSeenOnboarding;

      final loc = state.matchedLocation;
      final isAuthRoute = loc == '/login' || loc == '/signup' || loc == '/forgot-password';
      final isGuestRoute = loc == '/discover' || loc == '/onboarding';

      // Show splash while loading
      if (isLoading) return '/';

      // Show onboarding for first-time users
      if (!hasSeenOnboarding && loc != '/onboarding') {
        return '/onboarding';
      }

      // Unauthenticated: allow guest routes and auth routes, else -> discover
      if (!isLoggedIn && !isAuthRoute && !isGuestRoute) {
        return '/discover';
      }

      // Authenticated: redirect away from auth/splash/discover to home
      if (isLoggedIn && (isAuthRoute || loc == '/' || loc == '/discover')) {
        return '/home';
      }

      return null;
    },
    routes: [
      GoRoute(
        path: '/',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: '/onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: '/discover',
        builder: (context, state) => const DiscoverScreen(),
      ),
      GoRoute(
        path: '/login',
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: '/signup',
        builder: (context, state) => const SignupScreen(),
      ),
      GoRoute(
        path: '/forgot-password',
        builder: (context, state) => const ForgotPasswordScreen(),
      ),
      GoRoute(
        path: '/home',
        builder: (context, state) => const HomeScreen(),
      ),
      GoRoute(
        path: '/settings',
        builder: (context, state) => const SettingsScreen(),
      ),
      GoRoute(
        path: '/notifications',
        builder: (context, state) => const NotificationsScreen(),
      ),
      GoRoute(
        path: '/tutors/:id',
        builder: (context, state) => TutorDetailScreen(
          tutorId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/courses/:id',
        builder: (context, state) => CourseDetailScreen(
          courseId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/payment/:bookingId',
        builder: (context, state) => PaymentScreen(
          bookingId: state.pathParameters['bookingId']!,
        ),
      ),
      GoRoute(
        path: '/classroom/:bookingId',
        builder: (context, state) => ClassroomScreen(
          bookingId: state.pathParameters['bookingId']!,
        ),
      ),
      GoRoute(
        path: '/ai-helper',
        builder: (context, state) => const AiHelperScreen(),
      ),
      GoRoute(
        path: '/quiz',
        builder: (context, state) => const AiQuizScreen(),
      ),
      GoRoute(
        path: '/creator-onboarding',
        builder: (context, state) => const CreatorOnboardingScreen(),
      ),
      GoRoute(
        path: '/communities',
        builder: (context, state) => const CommunityListScreen(),
      ),
      GoRoute(
        path: '/community/:id',
        builder: (context, state) => CommunityFeedScreen(
          communityId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/community/:communityId/room/:roomId',
        builder: (context, state) => RoomScreen(
          communityId: state.pathParameters['communityId']!,
          roomId: state.pathParameters['roomId']!,
          roomName: state.uri.queryParameters['name'] ?? 'Room',
        ),
      ),
      GoRoute(
        path: '/workshops',
        builder: (context, state) => const WorkshopListScreen(),
      ),
      GoRoute(
        path: '/workshop/create',
        builder: (context, state) => const CreateWorkshopScreen(),
      ),
      GoRoute(
        path: '/workshop/:id',
        builder: (context, state) => WorkshopDetailScreen(
          workshopId: state.pathParameters['id']!,
        ),
      ),
      GoRoute(
        path: '/workshop/:id/live',
        builder: (context, state) => WorkshopLiveScreen(
          workshopId: state.pathParameters['id']!,
        ),
      ),      GoRoute(
        path: '/memberships',
        builder: (context, state) => const MembershipScreen(),
      ),
      GoRoute(
        path: '/membership-plans',
        builder: (context, state) => const MembershipPlansScreen(),
      ),      GoRoute(
        path: '/products',
        builder: (context, state) => const ProductListScreen(),
      ),
      GoRoute(
        path: '/product/:productId',
        builder: (context, state) => ProductDetailScreen(
          productId: state.pathParameters['productId']!,
        ),
      ),      GoRoute(
        path: '/chat/:conversationId',
        builder: (context, state) => ChatScreen(
          conversationId: state.pathParameters['conversationId']!,
          recipientName: state.uri.queryParameters['name'] ?? 'Chat',
        ),
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 64, color: AppColors.error),
            const SizedBox(height: 16),
            const Text('Page Not Found', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Text(state.uri.toString(), style: const TextStyle(color: AppColors.textSecondary)),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => context.go('/home'),
              child: const Text('Go Home'),
            ),
          ],
        ),
      ),
    ),
  );
});