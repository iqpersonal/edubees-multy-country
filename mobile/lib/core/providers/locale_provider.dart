import 'package:flutter/material.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:shared_preferences/shared_preferences.dart';

part 'locale_provider.g.dart';

@riverpod
class LocaleNotifier extends _$LocaleNotifier {
  static const String _localeKey = 'selected_locale';
  
  @override
  Locale build() {
    // Load saved locale asynchronously
    _loadLocale();
    return const Locale('en'); // Default to English
  }
  
  Future<void> _loadLocale() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final savedLocale = prefs.getString(_localeKey);
      if (savedLocale != null && ['en', 'ar'].contains(savedLocale)) {
        state = Locale(savedLocale);
      }
    } catch (e) {
      debugPrint('Error loading locale: $e');
    }
  }

  Future<void> toggle() async {
    final newLocale = state.languageCode == 'en' ? const Locale('ar') : const Locale('en');
    await setLocale(newLocale);
  }

  Future<void> setLocale(Locale locale) async {
    if (!['en', 'ar'].contains(locale.languageCode)) return;
    state = locale;
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_localeKey, locale.languageCode);
    } catch (e) {
      debugPrint('Error saving locale: $e');
    }
  }
}
