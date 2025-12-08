import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_ar.dart';
import 'app_localizations_en.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
      : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
    delegate,
    GlobalMaterialLocalizations.delegate,
    GlobalCupertinoLocalizations.delegate,
    GlobalWidgetsLocalizations.delegate,
  ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('ar'),
    Locale('en')
  ];

  /// No description provided for @appTitle.
  ///
  /// In en, this message translates to:
  /// **'Talimi'**
  String get appTitle;

  /// No description provided for @landingTagline.
  ///
  /// In en, this message translates to:
  /// **'Master Any Subject'**
  String get landingTagline;

  /// No description provided for @landingSubTagline.
  ///
  /// In en, this message translates to:
  /// **'Connect with top tutors for personalized learning.'**
  String get landingSubTagline;

  /// No description provided for @getStarted.
  ///
  /// In en, this message translates to:
  /// **'Get Started'**
  String get getStarted;

  /// No description provided for @login.
  ///
  /// In en, this message translates to:
  /// **'Login'**
  String get login;

  /// No description provided for @email.
  ///
  /// In en, this message translates to:
  /// **'Email'**
  String get email;

  /// No description provided for @password.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get password;

  /// No description provided for @student.
  ///
  /// In en, this message translates to:
  /// **'Student'**
  String get student;

  /// No description provided for @tutor.
  ///
  /// In en, this message translates to:
  /// **'Tutor'**
  String get tutor;

  /// No description provided for @signIn.
  ///
  /// In en, this message translates to:
  /// **'Sign In'**
  String get signIn;

  /// No description provided for @signOut.
  ///
  /// In en, this message translates to:
  /// **'Sign Out'**
  String get signOut;

  /// No description provided for @dontHaveAccount.
  ///
  /// In en, this message translates to:
  /// **'Don\'t have an account?'**
  String get dontHaveAccount;

  /// No description provided for @register.
  ///
  /// In en, this message translates to:
  /// **'Register'**
  String get register;

  /// No description provided for @welcomeBack.
  ///
  /// In en, this message translates to:
  /// **'Welcome Back,'**
  String get welcomeBack;

  /// No description provided for @upcomingClasses.
  ///
  /// In en, this message translates to:
  /// **'Upcoming Classes'**
  String get upcomingClasses;

  /// No description provided for @heroTitlePrefix.
  ///
  /// In en, this message translates to:
  /// **'Master Your \n'**
  String get heroTitlePrefix;

  /// No description provided for @heroTitleSuffix.
  ///
  /// In en, this message translates to:
  /// **'Future'**
  String get heroTitleSuffix;

  /// No description provided for @heroSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Expert tutoring for Saudi National Curriculum, IGCSE, Qudrat, and Tahseeli.\nConnect with verified tutors and achieve your dream score.'**
  String get heroSubtitle;

  /// No description provided for @bookFreeTrial.
  ///
  /// In en, this message translates to:
  /// **'Book a Free Trial'**
  String get bookFreeTrial;

  /// No description provided for @watchDemo.
  ///
  /// In en, this message translates to:
  /// **'Watch Demo'**
  String get watchDemo;

  /// No description provided for @whyChooseTalimi.
  ///
  /// In en, this message translates to:
  /// **'Why Choose Talimi?'**
  String get whyChooseTalimi;

  /// No description provided for @statStudents.
  ///
  /// In en, this message translates to:
  /// **'Students'**
  String get statStudents;

  /// No description provided for @statTutors.
  ///
  /// In en, this message translates to:
  /// **'Tutors'**
  String get statTutors;

  /// No description provided for @statRating.
  ///
  /// In en, this message translates to:
  /// **'Rating'**
  String get statRating;

  /// No description provided for @featureVerifiedTitle.
  ///
  /// In en, this message translates to:
  /// **'Verified Tutors'**
  String get featureVerifiedTitle;

  /// No description provided for @featureVerifiedDesc.
  ///
  /// In en, this message translates to:
  /// **'Connect with top-rated educators tailored to your specific curriculum needs.'**
  String get featureVerifiedDesc;

  /// No description provided for @featureFlexibleTitle.
  ///
  /// In en, this message translates to:
  /// **'Flexible Scheduling'**
  String get featureFlexibleTitle;

  /// No description provided for @featureFlexibleDesc.
  ///
  /// In en, this message translates to:
  /// **'Book sessions that fit your lifestyle, anytime and anywhere.'**
  String get featureFlexibleDesc;

  /// No description provided for @featureProgressTitle.
  ///
  /// In en, this message translates to:
  /// **'Track Progress'**
  String get featureProgressTitle;

  /// No description provided for @featureProgressDesc.
  ///
  /// In en, this message translates to:
  /// **'Monitor your improvement with smart analytics and detailed feedback.'**
  String get featureProgressDesc;

  /// No description provided for @welcomeBackTitle.
  ///
  /// In en, this message translates to:
  /// **'Welcome Back'**
  String get welcomeBackTitle;

  /// No description provided for @createAccount.
  ///
  /// In en, this message translates to:
  /// **'Create Account'**
  String get createAccount;

  /// No description provided for @loginSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Sign in to continue learning'**
  String get loginSubtitle;

  /// No description provided for @signupSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Sign up to start your journey'**
  String get signupSubtitle;

  /// No description provided for @fullName.
  ///
  /// In en, this message translates to:
  /// **'Full Name'**
  String get fullName;

  /// No description provided for @signUp.
  ///
  /// In en, this message translates to:
  /// **'Sign Up'**
  String get signUp;

  /// No description provided for @toggleToRegister.
  ///
  /// In en, this message translates to:
  /// **'Don\'t have an account? Sign Up'**
  String get toggleToRegister;

  /// No description provided for @toggleToLogin.
  ///
  /// In en, this message translates to:
  /// **'Already have an account? Login'**
  String get toggleToLogin;

  /// No description provided for @continueGuest.
  ///
  /// In en, this message translates to:
  /// **'Continue as Guest'**
  String get continueGuest;

  /// No description provided for @errorEnterEmailPassword.
  ///
  /// In en, this message translates to:
  /// **'Please enter email and password'**
  String get errorEnterEmailPassword;

  /// No description provided for @errorEnterName.
  ///
  /// In en, this message translates to:
  /// **'Please enter your name'**
  String get errorEnterName;

  /// No description provided for @errorAuthFailed.
  ///
  /// In en, this message translates to:
  /// **'Authentication Failed'**
  String get errorAuthFailed;

  /// No description provided for @navHome.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get navHome;

  /// No description provided for @navSearch.
  ///
  /// In en, this message translates to:
  /// **'Search'**
  String get navSearch;

  /// No description provided for @navBookings.
  ///
  /// In en, this message translates to:
  /// **'Bookings'**
  String get navBookings;

  /// No description provided for @navProfile.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get navProfile;

  /// No description provided for @searchComingSoon.
  ///
  /// In en, this message translates to:
  /// **'Search is coming soon!'**
  String get searchComingSoon;

  /// No description provided for @noTutorsFound.
  ///
  /// In en, this message translates to:
  /// **'No tutors found.'**
  String get noTutorsFound;

  /// No description provided for @pleaseSignIn.
  ///
  /// In en, this message translates to:
  /// **'Please sign in'**
  String get pleaseSignIn;

  /// No description provided for @noUpcomingClasses.
  ///
  /// In en, this message translates to:
  /// **'No upcoming classes'**
  String get noUpcomingClasses;

  /// No description provided for @findTutor.
  ///
  /// In en, this message translates to:
  /// **'Find a Tutor'**
  String get findTutor;

  /// No description provided for @joinClass.
  ///
  /// In en, this message translates to:
  /// **'Join Class'**
  String get joinClass;

  /// No description provided for @uP_NEXT.
  ///
  /// In en, this message translates to:
  /// **'UP NEXT'**
  String get uP_NEXT;

  /// No description provided for @confirmed.
  ///
  /// In en, this message translates to:
  /// **'Confirmed'**
  String get confirmed;

  /// No description provided for @settings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get settings;

  /// No description provided for @helpSupport.
  ///
  /// In en, this message translates to:
  /// **'Help & Support'**
  String get helpSupport;

  /// No description provided for @totalEarnings.
  ///
  /// In en, this message translates to:
  /// **'Total Earnings'**
  String get totalEarnings;

  /// No description provided for @hoursTaught.
  ///
  /// In en, this message translates to:
  /// **'Hours Taught'**
  String get hoursTaught;

  /// No description provided for @availability.
  ///
  /// In en, this message translates to:
  /// **'Availability'**
  String get availability;

  /// No description provided for @viewAll.
  ///
  /// In en, this message translates to:
  /// **'View All'**
  String get viewAll;

  /// No description provided for @bookTutor.
  ///
  /// In en, this message translates to:
  /// **'Book {tutorName}'**
  String bookTutor(String tutorName);

  /// No description provided for @availableSlots.
  ///
  /// In en, this message translates to:
  /// **'Available Slots for {date}'**
  String availableSlots(String date);

  /// No description provided for @noSlotsAvailable.
  ///
  /// In en, this message translates to:
  /// **'No slots available for this day.'**
  String get noSlotsAvailable;

  /// No description provided for @confirmBooking.
  ///
  /// In en, this message translates to:
  /// **'Confirm Booking'**
  String get confirmBooking;

  /// No description provided for @bookingConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Booking Confirmed!'**
  String get bookingConfirmed;

  /// No description provided for @bookingFailed.
  ///
  /// In en, this message translates to:
  /// **'Booking Failed'**
  String get bookingFailed;

  /// No description provided for @pleaseLoginFirst.
  ///
  /// In en, this message translates to:
  /// **'Please login first to enroll'**
  String get pleaseLoginFirst;

  /// No description provided for @myAvailability.
  ///
  /// In en, this message translates to:
  /// **'My Availability'**
  String get myAvailability;

  /// No description provided for @noUpcomingSlots.
  ///
  /// In en, this message translates to:
  /// **'No upcoming slots available.'**
  String get noUpcomingSlots;

  /// No description provided for @tapToAddSlot.
  ///
  /// In en, this message translates to:
  /// **'Tap + to add a new slot.'**
  String get tapToAddSlot;

  /// No description provided for @addAvailabilitySlot.
  ///
  /// In en, this message translates to:
  /// **'Add Availability Slot'**
  String get addAvailabilitySlot;

  /// No description provided for @date.
  ///
  /// In en, this message translates to:
  /// **'Date'**
  String get date;

  /// No description provided for @startTime.
  ///
  /// In en, this message translates to:
  /// **'Start Time'**
  String get startTime;

  /// No description provided for @durationFixed.
  ///
  /// In en, this message translates to:
  /// **'Duration: 1 Hour (Fixed)'**
  String get durationFixed;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancel;

  /// No description provided for @delete.
  ///
  /// In en, this message translates to:
  /// **'Delete'**
  String get delete;

  /// No description provided for @addSlot.
  ///
  /// In en, this message translates to:
  /// **'Add Slot'**
  String get addSlot;

  /// No description provided for @deleteSlotTitle.
  ///
  /// In en, this message translates to:
  /// **'Delete Slot?'**
  String get deleteSlotTitle;

  /// No description provided for @deleteSlotContent.
  ///
  /// In en, this message translates to:
  /// **'This will remove this availability slot.'**
  String get deleteSlotContent;

  /// No description provided for @editProfile.
  ///
  /// In en, this message translates to:
  /// **'Edit Profile'**
  String get editProfile;

  /// No description provided for @basicInfo.
  ///
  /// In en, this message translates to:
  /// **'Basic Info'**
  String get basicInfo;

  /// No description provided for @displayName.
  ///
  /// In en, this message translates to:
  /// **'Display Name'**
  String get displayName;

  /// No description provided for @bioLabel.
  ///
  /// In en, this message translates to:
  /// **'Bio / About Me'**
  String get bioLabel;

  /// No description provided for @professionalDetails.
  ///
  /// In en, this message translates to:
  /// **'Professional Details'**
  String get professionalDetails;

  /// No description provided for @subjectsLabel.
  ///
  /// In en, this message translates to:
  /// **'Subjects (comma separated)'**
  String get subjectsLabel;

  /// No description provided for @subjectsHint.
  ///
  /// In en, this message translates to:
  /// **'Math, Physics, English'**
  String get subjectsHint;

  /// No description provided for @hourlyRateLabel.
  ///
  /// In en, this message translates to:
  /// **'Hourly Rate (\$)'**
  String get hourlyRateLabel;

  /// No description provided for @qualificationsLabel.
  ///
  /// In en, this message translates to:
  /// **'Qualifications'**
  String get qualificationsLabel;

  /// No description provided for @profileUpdated.
  ///
  /// In en, this message translates to:
  /// **'Profile Updated Successfully'**
  String get profileUpdated;

  /// No description provided for @errorLoadingProfile.
  ///
  /// In en, this message translates to:
  /// **'Error loading profile: {error}'**
  String errorLoadingProfile(String error);

  /// No description provided for @courseDetails.
  ///
  /// In en, this message translates to:
  /// **'Course Details'**
  String get courseDetails;

  /// No description provided for @courseLevel.
  ///
  /// In en, this message translates to:
  /// **'Level'**
  String get courseLevel;

  /// No description provided for @courseCurriculum.
  ///
  /// In en, this message translates to:
  /// **'Curriculum'**
  String get courseCurriculum;

  /// No description provided for @coursePrice.
  ///
  /// In en, this message translates to:
  /// **'Price'**
  String get coursePrice;

  /// No description provided for @courseTutor.
  ///
  /// In en, this message translates to:
  /// **'Tutor'**
  String get courseTutor;

  /// No description provided for @enrollNow.
  ///
  /// In en, this message translates to:
  /// **'Enroll Now'**
  String get enrollNow;

  /// No description provided for @errorLoadingCourse.
  ///
  /// In en, this message translates to:
  /// **'Error loading course: {error}'**
  String errorLoadingCourse(String error);

  /// No description provided for @enrollmentSuccess.
  ///
  /// In en, this message translates to:
  /// **'Successfully enrolled in course!'**
  String get enrollmentSuccess;

  /// No description provided for @enrollmentError.
  ///
  /// In en, this message translates to:
  /// **'Enrollment failed. Please try again.'**
  String get enrollmentError;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['ar', 'en'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'ar':
      return AppLocalizationsAr();
    case 'en':
      return AppLocalizationsEn();
  }

  throw FlutterError(
      'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
      'an issue with the localizations generation tool. Please file an issue '
      'on GitHub with a reproducible sample app and the gen-l10n configuration '
      'that was used.');
}
