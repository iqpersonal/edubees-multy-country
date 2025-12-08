import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:go_router/go_router.dart';
import 'package:talimi_mobile/core/theme/app_theme.dart';
import 'package:talimi_mobile/l10n/app_localizations.dart';

class PublicTutorsListScreen extends ConsumerStatefulWidget {
  const PublicTutorsListScreen({super.key});

  @override
  ConsumerState<PublicTutorsListScreen> createState() =>
      _PublicTutorsListScreenState();
}

class _PublicTutorsListScreenState extends ConsumerState<PublicTutorsListScreen> {
  final TextEditingController _searchController = TextEditingController();
  String _selectedSubject = 'All';
  List<String> subjects = ['All'];

  @override
  void initState() {
    super.initState();
    _loadSubjects();
  }

  Future<void> _loadSubjects() async {
    try {
      final snapshot = await FirebaseFirestore.instance
          .collection('users')
          .where('role', isEqualTo: 'tutor')
          .where('verified', isEqualTo: true)
          .get();

      final uniqueSubjects = <String>{'All'};
      for (var doc in snapshot.docs) {
        final subjects = List<String>.from(doc['subjects'] ?? []);
        uniqueSubjects.addAll(subjects);
      }

      setState(() {
        subjects = uniqueSubjects.toList();
      });
    } catch (e) {
      debugPrint('Error loading subjects: $e');
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Query<Map<String, dynamic>> _buildQuery() {
    Query<Map<String, dynamic>> query = FirebaseFirestore.instance
        .collection('users')
        .where('role', isEqualTo: 'tutor')
        .where('verified', isEqualTo: true);

    return query;
  }

  List<Map<String, dynamic>> _filterTutorsBySearch(
      List<Map<String, dynamic>> tutors) {
    if (_searchController.text.isEmpty && _selectedSubject == 'All') {
      return tutors;
    }

    final searchTerm = _searchController.text.toLowerCase();
    return tutors.where((tutor) {
      final name = (tutor['name'] ?? '').toString().toLowerCase();
      final bio = (tutor['bio'] ?? '').toString().toLowerCase();
      final subjects = List<String>.from(
        tutor['subjects']?.map((s) => s.toString().toLowerCase()) ?? [],
      );

      final matchesSearch =
          name.contains(searchTerm) || bio.contains(searchTerm);
      final matchesSubject = _selectedSubject == 'All' ||
          subjects
              .any((s) => s.toLowerCase() == _selectedSubject.toLowerCase());

      return matchesSearch && matchesSubject;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.findTutor ?? 'Find a Tutor'),
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: CustomScrollView(
        slivers: [
          // Search Bar
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: TextField(
                controller: _searchController,
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  hintText: 'Search tutors...',
                  prefixIcon: const Icon(Icons.search),
                  suffixIcon: _searchController.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear),
                          onPressed: () {
                            _searchController.clear();
                            setState(() {});
                          },
                        )
                      : null,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 12,
                  ),
                ),
              ),
            ),
          ),

          // Subject Filter
          SliverToBoxAdapter(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Subject',
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 12,
                      color: Colors.grey,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: subjects
                        .map((subject) => FilterChip(
                              selected: _selectedSubject == subject,
                              label: Text(subject),
                              onSelected: (_) {
                                setState(() => _selectedSubject = subject);
                              },
                              backgroundColor: Colors.grey[200],
                              selectedColor: AppTheme.primaryColor,
                              labelStyle: TextStyle(
                                color: _selectedSubject == subject
                                    ? Colors.white
                                    : Colors.black,
                              ),
                            ))
                        .toList(),
                  ),
                ],
              ),
            ),
          ),

          const SliverToBoxAdapter(child: SizedBox(height: 24)),

          // Tutors List
          StreamBuilder<QuerySnapshot>(
            stream: _buildQuery().snapshots(),
            builder: (context, snapshot) {
              if (snapshot.hasError) {
                return SliverToBoxAdapter(
                  child: Center(
                    child: Text(
                      'Error: ${snapshot.error}',
                    ),
                  ),
                );
              }

              if (snapshot.connectionState == ConnectionState.waiting) {
                return const SliverToBoxAdapter(
                  child: Center(child: CircularProgressIndicator()),
                );
              }

              final docs = snapshot.data?.docs ?? [];
              final tutorsData = docs
                  .map((doc) => {...doc.data() as Map<String, dynamic>, 'id': doc.id})
                  .toList();

              final filteredTutors = _filterTutorsBySearch(tutorsData);

              if (filteredTutors.isEmpty) {
                return SliverToBoxAdapter(
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.all(32),
                      child: Column(
                        children: [
                          Icon(
                            Icons.person_outline,
                            size: 64,
                            color: Colors.grey[400],
                          ),
                          const SizedBox(height: 16),
                          Text(
                            'No tutors found',
                            style: TextStyle(
                              fontSize: 16,
                              color: Colors.grey[600],
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'Try a different search',
                            style: TextStyle(
                              fontSize: 14,
                              color: Colors.grey[500],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }

              return SliverPadding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                sliver: SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (context, index) {
                      final tutor = filteredTutors[index];
                      return _TutorCard(tutor: tutor);
                    },
                    childCount: filteredTutors.length,
                  ),
                ),
              );
            },
          ),

          const SliverToBoxAdapter(child: SizedBox(height: 32)),
        ],
      ),
    );
  }
}

class _TutorCard extends StatelessWidget {
  final Map<String, dynamic> tutor;

  const _TutorCard({required this.tutor});

  @override
  Widget build(BuildContext context) {
    final name = tutor['name'] ?? 'Unknown Tutor';
    final subjects = List<String>.from(tutor['subjects'] ?? []);
    final rating = (tutor['rating'] ?? 0).toDouble();
    final reviewCount = tutor['reviewCount'] ?? 0;
    final hourlyRate = tutor['hourlyRate'] ?? 0;
    final currency = tutor['currency'] ?? 'SAR';
    final bio = tutor['bio'] ?? '';
    final profileImage = tutor['profileImage'] as String?;

    return GestureDetector(
      onTap: () => context.push('/tutor/${tutor['id']}'),
      child: Card(
        margin: const EdgeInsets.only(bottom: 16),
        elevation: 2,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Profile Image
                  Container(
                    width: 70,
                    height: 70,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.grey[300],
                      image: profileImage != null
                          ? DecorationImage(
                              image: NetworkImage(profileImage),
                              fit: BoxFit.cover,
                            )
                          : null,
                    ),
                    child: profileImage == null
                        ? Center(
                            child: Text(
                              name.isNotEmpty ? name[0].toUpperCase() : '?',
                              style: const TextStyle(
                                fontSize: 28,
                                fontWeight: FontWeight.bold,
                                color: Colors.grey,
                              ),
                            ),
                          )
                        : null,
                  ),
                  const SizedBox(width: 16),
                  // Tutor Info
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          name,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 6),
                        // Rating
                        Row(
                          children: [
                            const Icon(Icons.star_rounded,
                                size: 18, color: Colors.amber),
                            const SizedBox(width: 4),
                            Text(
                              rating.toStringAsFixed(1),
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 13,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              '($reviewCount)',
                              style: TextStyle(
                                fontSize: 12,
                                color: Colors.grey[600],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        // Price
                        Text(
                          '$hourlyRate $currency/hr',
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: AppTheme.primaryColor,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              // Bio (if available)
              if (bio.isNotEmpty)
                Text(
                  bio,
                  style: TextStyle(
                    fontSize: 13,
                    color: Colors.grey[700],
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              if (bio.isNotEmpty) const SizedBox(height: 12),
              // Subjects
              Wrap(
                spacing: 8,
                children: subjects
                    .take(3)
                    .map(
                      (subject) => Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryColor.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          subject,
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppTheme.primaryColor,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    )
                    .toList(),
              ),
              if (subjects.length > 3)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    '+${subjects.length - 3} more',
                    style: TextStyle(
                      fontSize: 11,
                      color: Colors.grey[600],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
