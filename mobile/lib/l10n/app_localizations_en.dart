// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Talimi';

  @override
  String get landingTagline => 'Master Any Subject';

  @override
  String get landingSubTagline =>
      'Connect with top tutors for personalized learning.';

  @override
  String get getStarted => 'Get Started';

  @override
  String get login => 'Login';

  @override
  String get email => 'Email';

  @override
  String get password => 'Password';

  @override
  String get student => 'Student';

  @override
  String get tutor => 'Tutor';

  @override
  String get signIn => 'Sign In';

  @override
  String get signOut => 'Sign Out';

  @override
  String get dontHaveAccount => 'Don\'t have an account?';

  @override
  String get register => 'Register';

  @override
  String get welcomeBack => 'Welcome Back,';

  @override
  String get upcomingClasses => 'Upcoming Classes';

  @override
  String get heroTitlePrefix => 'Master Your \n';

  @override
  String get heroTitleSuffix => 'Future';

  @override
  String get heroSubtitle =>
      'Expert tutoring for Saudi National Curriculum, IGCSE, Qudrat, and Tahseeli.\nConnect with verified tutors and achieve your dream score.';

  @override
  String get bookFreeTrial => 'Book a Free Trial';

  @override
  String get watchDemo => 'Watch Demo';

  @override
  String get whyChooseTalimi => 'Why Choose Talimi?';

  @override
  String get statStudents => 'Students';

  @override
  String get statTutors => 'Tutors';

  @override
  String get statRating => 'Rating';

  @override
  String get featureVerifiedTitle => 'Verified Tutors';

  @override
  String get featureVerifiedDesc =>
      'Connect with top-rated educators tailored to your specific curriculum needs.';

  @override
  String get featureFlexibleTitle => 'Flexible Scheduling';

  @override
  String get featureFlexibleDesc =>
      'Book sessions that fit your lifestyle, anytime and anywhere.';

  @override
  String get featureProgressTitle => 'Track Progress';

  @override
  String get featureProgressDesc =>
      'Monitor your improvement with smart analytics and detailed feedback.';

  @override
  String get welcomeBackTitle => 'Welcome Back';

  @override
  String get createAccount => 'Create Account';

  @override
  String get loginSubtitle => 'Sign in to continue learning';

  @override
  String get signupSubtitle => 'Sign up to start your journey';

  @override
  String get fullName => 'Full Name';

  @override
  String get signUp => 'Sign Up';

  @override
  String get toggleToRegister => 'Don\'t have an account? Sign Up';

  @override
  String get toggleToLogin => 'Already have an account? Login';

  @override
  String get continueGuest => 'Continue as Guest';

  @override
  String get errorEnterEmailPassword => 'Please enter email and password';

  @override
  String get errorEnterName => 'Please enter your name';

  @override
  String get errorAuthFailed => 'Authentication Failed';

  @override
  String get navHome => 'Home';

  @override
  String get navSearch => 'Search';

  @override
  String get navBookings => 'Bookings';

  @override
  String get navProfile => 'Profile';

  @override
  String get searchComingSoon => 'Search is coming soon!';

  @override
  String get noTutorsFound => 'No tutors found.';

  @override
  String get pleaseSignIn => 'Please sign in';

  @override
  String get noUpcomingClasses => 'No upcoming classes';

  @override
  String get findTutor => 'Find a Tutor';

  @override
  String get joinClass => 'Join Class';

  @override
  String get uP_NEXT => 'UP NEXT';

  @override
  String get confirmed => 'Confirmed';

  @override
  String get settings => 'Settings';

  @override
  String get helpSupport => 'Help & Support';

  @override
  String get totalEarnings => 'Total Earnings';

  @override
  String get hoursTaught => 'Hours Taught';

  @override
  String get availability => 'Availability';

  @override
  String get viewAll => 'View All';

  @override
  String bookTutor(String tutorName) {
    return 'Book $tutorName';
  }

  @override
  String availableSlots(String date) {
    return 'Available Slots for $date';
  }

  @override
  String get noSlotsAvailable => 'No slots available for this day.';

  @override
  String get confirmBooking => 'Confirm Booking';

  @override
  String get bookingConfirmed => 'Booking Confirmed!';

  @override
  String get bookingFailed => 'Booking Failed';

  @override
  String get pleaseLoginFirst => 'Please login first to enroll';

  @override
  String get myAvailability => 'My Availability';

  @override
  String get noUpcomingSlots => 'No upcoming slots available.';

  @override
  String get tapToAddSlot => 'Tap + to add a new slot.';

  @override
  String get addAvailabilitySlot => 'Add Availability Slot';

  @override
  String get date => 'Date';

  @override
  String get startTime => 'Start Time';

  @override
  String get durationFixed => 'Duration: 1 Hour (Fixed)';

  @override
  String get cancel => 'Cancel';

  @override
  String get delete => 'Delete';

  @override
  String get addSlot => 'Add Slot';

  @override
  String get deleteSlotTitle => 'Delete Slot?';

  @override
  String get deleteSlotContent => 'This will remove this availability slot.';

  @override
  String get editProfile => 'Edit Profile';

  @override
  String get basicInfo => 'Basic Info';

  @override
  String get displayName => 'Display Name';

  @override
  String get bioLabel => 'Bio / About Me';

  @override
  String get professionalDetails => 'Professional Details';

  @override
  String get subjectsLabel => 'Subjects (comma separated)';

  @override
  String get subjectsHint => 'Math, Physics, English';

  @override
  String get hourlyRateLabel => 'Hourly Rate (\$)';

  @override
  String get qualificationsLabel => 'Qualifications';

  @override
  String get profileUpdated => 'Profile Updated Successfully';

  @override
  String errorLoadingProfile(String error) {
    return 'Error loading profile: $error';
  }

  @override
  String get courseDetails => 'Course Details';

  @override
  String get courseLevel => 'Level';

  @override
  String get courseCurriculum => 'Curriculum';

  @override
  String get coursePrice => 'Price';

  @override
  String get courseTutor => 'Tutor';

  @override
  String get enrollNow => 'Enroll Now';

  @override
  String errorLoadingCourse(String error) {
    return 'Error loading course: $error';
  }

  @override
  String get enrollmentSuccess => 'Successfully enrolled in course!';

  @override
  String get enrollmentError => 'Enrollment failed. Please try again.';
}
