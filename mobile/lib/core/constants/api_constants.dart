class ApiConstants {
  ApiConstants._();

  static const baseUrl =
      String.fromEnvironment('API_BASE_URL',
          defaultValue: 'https://us-central1-gen-lang-client-0566878537.cloudfunctions.net/api');

  static const apiPrefix = '/api/v1';

  // Auth
  static const login = '/auth/login';
  static const signup = '/auth/signup';

  // Courses
  static const courses = '/courses';

  // Classes
  static const classes = '/classes';

  // Tutors
  static const tutors = '/tutors';

  // AI
  static const aiChat = '/ai/chat';
  static const aiQuiz = '/ai/quiz';

  // Payments
  static const payments = '/payments';

  // Syllabus
  static const syllabus = '/syllabus';

  // Agora app ID — fetched from server via /classes/:bookingId/join endpoint
  // Do NOT hardcode credentials in client code
}
