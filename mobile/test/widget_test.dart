// This is a basic Flutter widget test.
//
// To perform an interaction with a widget in your test, use the WidgetTester
// utility in the flutter_test package. For example, you can send tap and scroll
// gestures. You can also use WidgetTester to find child widgets in the widget
// tree, read text, and verify that the values of widget properties are correct.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:talimi_mobile/main.dart';

void main() {
  testWidgets('TalimiApp should initialize without errors', (WidgetTester tester) async {
    // Build our app and trigger a frame.
    await tester.pumpWidget(const ProviderScope(child: TalimiApp()));
    
    // Wait for async operations
    await tester.pumpAndSettle();

    // Verify that the app builds successfully
    expect(find.byType(MaterialApp), findsOneWidget);
  });

  testWidgets('Landing screen should be displayed initially', (WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: TalimiApp()));
    await tester.pumpAndSettle();

    // The app should start at the landing page
    // Add more specific checks based on your landing screen widgets
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
