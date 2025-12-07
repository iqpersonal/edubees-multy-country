// File generated manually based on Firebase SDK Config
import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      return web;
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        throw UnsupportedError(
          'DefaultFirebaseOptions have not been configured for ios - '
          'you can reconfigure this by running the FlutterFire CLI again.',
        );
      case TargetPlatform.macOS:
        throw UnsupportedError(
          'DefaultFirebaseOptions have not been configured for macos - '
          'you can reconfigure this by running the FlutterFire CLI again.',
        );
      case TargetPlatform.windows:
        throw UnsupportedError(
          'DefaultFirebaseOptions have not been configured for windows - '
          'you can reconfigure this by running the FlutterFire CLI again.',
        );
      case TargetPlatform.linux:
        throw UnsupportedError(
          'DefaultFirebaseOptions have not been configured for linux - '
          'you can reconfigure this by running the FlutterFire CLI again.',
        );
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: 'AIzaSyBKkygRusgr6Xk-SMboDPPxExpKoNOVlS4',
    appId: '1:889206457686:web:0a983c52cad0a5bd5242f7',
    messagingSenderId: '889206457686',
    projectId: 'talimi-fb960',
    authDomain: 'talimi-fb960.firebaseapp.com',
    storageBucket: 'talimi-fb960.firebasestorage.app',
    measurementId: 'G-7Z7477P791',
  );

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyCvfHo67drUFdKON7mhl0_uXJ8tvS5IuHg',
    appId: '1:889206457686:android:57347f97a94c66245242f7',
    messagingSenderId: '889206457686',
    projectId: 'talimi-fb960',
    storageBucket: 'talimi-fb960.firebasestorage.app',
  );
}
