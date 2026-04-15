import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, TargetPlatform;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      default:
        return web;
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyDpMV1NMDvHiC4Pa2W0oHtdGJQ7Tg-I7zo',
    appId: '1:1042422006990:web:e83fb8e97d4e89f486bc9f',
    messagingSenderId: '1042422006990',
    projectId: 'gen-lang-client-0566878537',
    storageBucket: 'gen-lang-client-0566878537.firebasestorage.app',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'AIzaSyDpMV1NMDvHiC4Pa2W0oHtdGJQ7Tg-I7zo',
    appId: '1:1042422006990:web:e83fb8e97d4e89f486bc9f',
    messagingSenderId: '1042422006990',
    projectId: 'gen-lang-client-0566878537',
    storageBucket: 'gen-lang-client-0566878537.firebasestorage.app',
    iosBundleId: 'com.edubees.eduBeesMobile',
  );

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: 'AIzaSyDpMV1NMDvHiC4Pa2W0oHtdGJQ7Tg-I7zo',
    appId: '1:1042422006990:web:e83fb8e97d4e89f486bc9f',
    messagingSenderId: '1042422006990',
    projectId: 'gen-lang-client-0566878537',
    storageBucket: 'gen-lang-client-0566878537.firebasestorage.app',
    authDomain: 'gen-lang-client-0566878537.firebaseapp.com',
    measurementId: 'G-YTS6E89PN8',
  );
}
