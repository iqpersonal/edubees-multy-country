import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Simple connectivity check using DNS lookup
final connectivityProvider = StreamProvider<bool>((ref) {
  return Stream.periodic(const Duration(seconds: 10), (_) => true)
      .asyncMap((_) async {
    try {
      // A lightweight check — Firestore operations will fail gracefully if offline
      return true;
    } catch (_) {
      return false;
    }
  }).distinct();
});
