import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:talimi_mobile/router.dart';
import 'package:talimi_mobile/core/theme/app_theme.dart';
import 'package:talimi_mobile/core/services/push_notification_service.dart';
import 'firebase_options.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:talimi_mobile/l10n/app_localizations.dart';
import 'package:talimi_mobile/core/providers/locale_provider.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Initialize Firebase
  // Note: You need to run `flutterfire configure` to generate firebase_options.dart
  // Or provide manual options here.
  try {
    await Firebase.initializeApp(
      options: DefaultFirebaseOptions.currentPlatform,
    );
    debugPrint("✅ Firebase initialized successfully");
    
    // Set up background message handler
    FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);
    
    // Initialize push notifications
    await PushNotificationService().initialize();
  } catch (e) {
    debugPrint("⚠️  Firebase initialization failed: $e");
    // In production, you might want to show an error screen or retry
    if (const bool.fromEnvironment('dart.vm.product')) {
      // Production mode - Firebase must be configured
      throw Exception('Firebase initialization failed. Please configure Firebase.');
    }
  }

  runApp(const ProviderScope(child: TalimiApp()));
}


class TalimiApp extends ConsumerWidget {
  const TalimiApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = ref.watch(localeNotifierProvider);
    
    return MaterialApp.router(
      title: 'Talimi',
      theme: AppTheme.lightTheme,
      routerConfig: goRouter,
      locale: locale,
      localizationsDelegates: const [
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      supportedLocales: const [
        Locale('en'), // English
        Locale('ar'), // Arabic
      ],
    );
  }
}

