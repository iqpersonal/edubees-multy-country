import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/user_model.dart';
import '../services/auth_service.dart';
import '../services/api_service.dart';

// Auth service singleton
final authServiceProvider = Provider<AuthService>((ref) => AuthService());

// API service
final apiServiceProvider = Provider<ApiService>((ref) {
  return ApiService(ref.read(authServiceProvider));
});

// Firebase auth state stream
final authStateProvider = StreamProvider<User?>((ref) {
  return ref.read(authServiceProvider).authStateChanges;
});

// Current user model (fetched from Firestore)
final userModelProvider =
    AsyncNotifierProvider<UserModelNotifier, UserModel?>(() {
  return UserModelNotifier();
});

class UserModelNotifier extends AsyncNotifier<UserModel?> {
  @override
  Future<UserModel?> build() async {
    final authState = ref.watch(authStateProvider);
    final user = authState.valueOrNull;
    if (user == null) return null;
    return ref.read(authServiceProvider).getCurrentUserModel();
  }

  Future<void> refresh() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() {
      return ref.read(authServiceProvider).getCurrentUserModel();
    });
  }
}

// Auth actions notifier
final authActionsProvider =
    NotifierProvider<AuthActionsNotifier, AsyncValue<void>>(() {
  return AuthActionsNotifier();
});

class AuthActionsNotifier extends Notifier<AsyncValue<void>> {
  @override
  AsyncValue<void> build() => const AsyncData(null);

  Future<UserModel> signIn({
    required String email,
    required String password,
  }) async {
    state = const AsyncLoading();
    try {
      final user = await ref.read(authServiceProvider).signIn(
            email: email,
            password: password,
          );
      state = const AsyncData(null);
      return user;
    } catch (e) {
      state = AsyncError(e, StackTrace.current);
      rethrow;
    }
  }

  Future<UserModel> signUp({
    required String name,
    required String email,
    required String password,
    required String role,
  }) async {
    state = const AsyncLoading();
    try {
      final user = await ref.read(authServiceProvider).signUp(
            name: name,
            email: email,
            password: password,
            role: role,
          );
      state = const AsyncData(null);
      return user;
    } catch (e) {
      state = AsyncError(e, StackTrace.current);
      rethrow;
    }
  }

  Future<void> signOut() async {
    state = const AsyncLoading();
    try {
      await ref.read(authServiceProvider).signOut();
      state = const AsyncData(null);
    } catch (e) {
      state = AsyncError(e, StackTrace.current);
      rethrow;
    }
  }

  Future<void> resetPassword(String email) async {
    state = const AsyncLoading();
    try {
      await ref.read(authServiceProvider).resetPassword(email);
      state = const AsyncData(null);
    } catch (e) {
      state = AsyncError(e, StackTrace.current);
      rethrow;
    }
  }
}
