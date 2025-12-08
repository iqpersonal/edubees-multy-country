import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';

class PushNotificationService {
  final FirebaseMessaging _firebaseMessaging = FirebaseMessaging.instance;
  
  // Singleton pattern
  static final PushNotificationService _instance = PushNotificationService._internal();
  factory PushNotificationService() => _instance;
  PushNotificationService._internal();

  Future<void> initialize() async {
    try {
      // Request permission for iOS
      NotificationSettings settings = await _firebaseMessaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
        provisional: false,
      );

      if (settings.authorizationStatus == AuthorizationStatus.authorized) {
        debugPrint('✅ User granted push notification permission');
      } else {
        debugPrint('⚠️  User declined push notification permission');
        return;
      }

      // Get FCM token
      String? token = await _firebaseMessaging.getToken();
      if (token != null) {
        debugPrint('📱 FCM Token: $token');
        // TODO: Send token to your backend to store in Firestore
        // await saveTokenToDatabase(token);
      }

      // Handle token refresh
      _firebaseMessaging.onTokenRefresh.listen((newToken) {
        debugPrint('🔄 FCM Token refreshed: $newToken');
        // TODO: Update token in backend
      });

      // Handle foreground messages
      FirebaseMessaging.onMessage.listen((RemoteMessage message) {
        debugPrint('📬 Foreground message received');
        debugPrint('Title: ${message.notification?.title}');
        debugPrint('Body: ${message.notification?.body}');
        debugPrint('Data: ${message.data}');
        
        // TODO: Show local notification when app is in foreground
        // _showLocalNotification(message);
      });

      // Handle background message tap
      FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
        debugPrint('🔔 Notification tapped (background)');
        _handleNotificationTap(message);
      });

      // Check if app was opened from terminated state via notification
      RemoteMessage? initialMessage = await _firebaseMessaging.getInitialMessage();
      if (initialMessage != null) {
        debugPrint('🚀 App opened from notification (terminated state)');
        _handleNotificationTap(initialMessage);
      }

    } catch (e) {
      debugPrint('❌ Error initializing push notifications: $e');
    }
  }

  void _handleNotificationTap(RemoteMessage message) {
    debugPrint('Handling notification tap: ${message.data}');
    
    // Navigate based on notification data
    final String? type = message.data['type'];
    final String? id = message.data['id']; // Used in switch cases below
    
    switch (type) {
      case 'booking':
        // Navigate to booking details
        // navigatorKey.currentState?.pushNamed('/class/$id');
        break;
      case 'message':
        // Navigate to messages
        // navigatorKey.currentState?.pushNamed('/messages/$id');
        break;
      case 'course':
        // Navigate to course details
        // navigatorKey.currentState?.pushNamed('/courses/$id');
        break;
      default:
        debugPrint('Unknown notification type: $type');
    }
  }

  // Subscribe to topic for targeted notifications
  Future<void> subscribeToTopic(String topic) async {
    try {
      await _firebaseMessaging.subscribeToTopic(topic);
      debugPrint('✅ Subscribed to topic: $topic');
    } catch (e) {
      debugPrint('❌ Error subscribing to topic: $e');
    }
  }

  // Unsubscribe from topic
  Future<void> unsubscribeFromTopic(String topic) async {
    try {
      await _firebaseMessaging.unsubscribeFromTopic(topic);
      debugPrint('✅ Unsubscribed from topic: $topic');
    } catch (e) {
      debugPrint('❌ Error unsubscribing from topic: $e');
    }
  }
}

// Background message handler (must be top-level function)
@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  debugPrint('📭 Background message received');
  debugPrint('Title: ${message.notification?.title}');
  debugPrint('Body: ${message.notification?.body}');
}
