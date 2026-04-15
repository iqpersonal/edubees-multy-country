import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// Handles deep link parsing for the app.
/// Supported deep links:
///   edubees://tutors/{id}
///   edubees://courses/{id}
///   edubees://classroom/{bookingId}
///   https://edubees.com/tutors/{id}
///   https://edubees.com/courses/{id}
class DeepLinkService {
  static void handleDeepLink(BuildContext context, Uri uri) {
    final path = uri.path;

    if (path.startsWith('/tutors/')) {
      context.push(path);
    } else if (path.startsWith('/courses/')) {
      context.push(path);
    } else if (path.startsWith('/classroom/')) {
      context.push(path);
    } else if (path.startsWith('/payment/')) {
      context.push(path);
    } else {
      context.go('/home');
    }
  }

  /// Convert a deep link URI to a GoRouter path
  static String? uriToPath(Uri uri) {
    // Handle custom scheme: edubees://tutors/abc123  
    if (uri.scheme == 'edubees') {
      return '/${uri.host}${uri.path}';
    }

    // Handle https scheme: https://edubees.com/tutors/abc123
    if (uri.scheme == 'https' || uri.scheme == 'http') {
      return uri.path;
    }

    return null;
  }
}
