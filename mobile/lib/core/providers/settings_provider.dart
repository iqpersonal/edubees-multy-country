import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

final sharedPrefsProvider = Provider<SharedPreferences>((ref) {
  throw UnimplementedError('Must be overridden in main.dart');
});

final settingsProvider = NotifierProvider<SettingsNotifier, AppSettings>(() {
  return SettingsNotifier();
});

class AppSettings {
  final bool isDarkMode;
  final bool notificationsEnabled;
  final bool classReminders;
  final bool promotionalEmails;
  final bool hasSeenOnboarding;

  const AppSettings({
    this.isDarkMode = false,
    this.notificationsEnabled = true,
    this.classReminders = true,
    this.promotionalEmails = false,
    this.hasSeenOnboarding = false,
  });

  AppSettings copyWith({
    bool? isDarkMode,
    bool? notificationsEnabled,
    bool? classReminders,
    bool? promotionalEmails,
    bool? hasSeenOnboarding,
  }) {
    return AppSettings(
      isDarkMode: isDarkMode ?? this.isDarkMode,
      notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
      classReminders: classReminders ?? this.classReminders,
      promotionalEmails: promotionalEmails ?? this.promotionalEmails,
      hasSeenOnboarding: hasSeenOnboarding ?? this.hasSeenOnboarding,
    );
  }
}

class SettingsNotifier extends Notifier<AppSettings> {
  SharedPreferences get _prefs => ref.read(sharedPrefsProvider);

  @override
  AppSettings build() {
    return AppSettings(
      isDarkMode: _prefs.getBool('isDarkMode') ?? false,
      notificationsEnabled: _prefs.getBool('notificationsEnabled') ?? true,
      classReminders: _prefs.getBool('classReminders') ?? true,
      promotionalEmails: _prefs.getBool('promotionalEmails') ?? false,
      hasSeenOnboarding: _prefs.getBool('hasSeenOnboarding') ?? false,
    );
  }

  Future<void> setDarkMode(bool value) async {
    await _prefs.setBool('isDarkMode', value);
    state = state.copyWith(isDarkMode: value);
  }

  Future<void> setNotifications(bool value) async {
    await _prefs.setBool('notificationsEnabled', value);
    state = state.copyWith(notificationsEnabled: value);
  }

  Future<void> setClassReminders(bool value) async {
    await _prefs.setBool('classReminders', value);
    state = state.copyWith(classReminders: value);
  }

  Future<void> setPromotionalEmails(bool value) async {
    await _prefs.setBool('promotionalEmails', value);
    state = state.copyWith(promotionalEmails: value);
  }

  Future<void> setOnboardingSeen() async {
    await _prefs.setBool('hasSeenOnboarding', true);
    state = state.copyWith(hasSeenOnboarding: true);
  }
}
