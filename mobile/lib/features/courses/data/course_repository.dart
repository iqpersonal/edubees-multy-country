import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:firebase_auth/firebase_auth.dart';
import '../models/course.dart';

class CourseRepository {
  // Production URL
  final String baseUrl = 'https://us-central1-talimi-fb960.cloudfunctions.net/api';
  // Use http://10.0.2.2:3000 for Android emulator if running locally
  // final String baseUrl = 'http://10.0.2.2:3000'; 

  Future<Course> createCourse(Map<String, dynamic> courseData) async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) {
      throw Exception('Not authenticated');
    }

    final token = await user.getIdToken();

    try {
      final response = await http.post(
        Uri.parse('$baseUrl/courses'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode(courseData),
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return Course.fromMap(data, data['id']);
      } else {
        final errorData = jsonDecode(response.body);
        throw Exception(errorData['error'] ?? 'Failed to create course');
      }
    } catch (e) {
      throw Exception('Failed to create course: $e');
    }
  }
}
