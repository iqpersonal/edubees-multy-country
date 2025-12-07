import 'package:flutter/material.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'locale_provider.g.dart';

@riverpod
class LocaleNotifier extends _$LocaleNotifier {
  @override
  Locale build() {
    // Default to English. 
    // TODO: Load from SharedPreferences
    return const Locale('en');
  }

  void toggle() {
    state = state.languageCode == 'en' ? const Locale('ar') : const Locale('en');
  }

  void setLocale(Locale locale) {
    if (!['en', 'ar'].contains(locale.languageCode)) return;
    state = locale;
  }
}
