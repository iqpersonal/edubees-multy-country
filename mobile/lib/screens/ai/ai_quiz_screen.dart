import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../core/providers/auth_provider.dart';
import '../../widgets/common/premium_card.dart';

class AiQuizScreen extends ConsumerStatefulWidget {
  const AiQuizScreen({super.key});
  @override
  ConsumerState<AiQuizScreen> createState() => _AiQuizScreenState();
}

class _AiQuizScreenState extends ConsumerState<AiQuizScreen> {
  String _selectedSubject = 'Mathematics';
  String _selectedDifficulty = 'Medium';
  double _questionCount = 5;
  bool _isGenerating = false;
  List<Map<String, dynamic>> _questions = [];
  int _currentIndex = 0;
  int? _selectedAnswer;
  int _score = 0;
  bool _quizDone = false;

  final _subjects = ['Mathematics', 'Science', 'English', 'History', 'Geography'];
  final _difficulties = ['Easy', 'Medium', 'Hard'];

  Future<void> _generateQuiz() async {
    setState(() => _isGenerating = true);
    try {
      final api = ref.read(apiServiceProvider);
      final response = await api.post('/ai/quiz', data: {
        'subject': _selectedSubject,
        'difficulty': _selectedDifficulty,
        'count': _questionCount.toInt(),
      });
      final data = response.data;
      if (data != null && data['questions'] != null) {
        setState(() {
          _questions = List<Map<String, dynamic>>.from(data['questions']);
          _currentIndex = 0; _selectedAnswer = null; _score = 0; _quizDone = false; _isGenerating = false;
        });
      } else {
        setState(() => _isGenerating = false);
        if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not generate quiz')));
      }
    } catch (e) {
      setState(() => _isGenerating = false);
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    }
  }

  void _selectAnswer(int index) {
    if (_selectedAnswer != null) return;
    final correct = _questions[_currentIndex]['correctAnswer'] as int? ?? 0;
    setState(() { _selectedAnswer = index; if (index == correct) _score++; });
  }

  void _nextQuestion() {
    if (_currentIndex + 1 >= _questions.length) {
      setState(() => _quizDone = true);
    } else {
      setState(() { _currentIndex++; _selectedAnswer = null; });
    }
  }

  void _resetQuiz() => setState(() { _questions = []; _quizDone = false; });

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;

    if (_quizDone) return _buildResults(premium);
    if (_questions.isNotEmpty) return _buildQuestion(premium);
    return _buildSetup(premium);
  }

  Widget _buildSetup(EduBeesPremiumTheme premium) {
    return Scaffold(
      backgroundColor: premium.softIvory,
      body: CustomScrollView(slivers: [
        SliverAppBar(expandedHeight: 160, pinned: true, backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
          flexibleSpace: FlexibleSpaceBar(
            title: Text('AI Quiz', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 20)),
            background: Container(
              decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight,
                  colors: [premium.deepCharcoal, premium.deepTeal])),
              child: Center(child: Icon(Icons.quiz_rounded, size: 48, color: Colors.white.withValues(alpha: 0.15))),
            ),
          ),
        ),
        SliverPadding(padding: const EdgeInsets.all(24), sliver: SliverList(delegate: SliverChildListDelegate([
          PremiumCard(child: Padding(padding: const EdgeInsets.all(20), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Subject', style: GoogleFonts.plusJakartaSans(fontSize: 15, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
            const SizedBox(height: 10),
            Wrap(spacing: 8, runSpacing: 8, children: _subjects.map((s) => FilterChip(
              label: Text(s), selected: _selectedSubject == s,
              onSelected: (_) => setState(() => _selectedSubject = s),
              selectedColor: premium.deepTeal, checkmarkColor: Colors.white,
              labelStyle: GoogleFonts.inter(fontSize: 13, color: _selectedSubject == s ? Colors.white : premium.deepCharcoal),
              side: BorderSide(color: _selectedSubject == s ? premium.deepTeal : Colors.grey.shade300),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
            )).toList()),
          ]))),
          const SizedBox(height: 16),
          PremiumCard(child: Padding(padding: const EdgeInsets.all(20), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Difficulty', style: GoogleFonts.plusJakartaSans(fontSize: 15, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
            const SizedBox(height: 10),
            Row(children: _difficulties.map((d) => Expanded(child: Padding(
              padding: EdgeInsets.only(right: d != _difficulties.last ? 8 : 0),
              child: GestureDetector(
                onTap: () => setState(() => _selectedDifficulty = d),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  decoration: BoxDecoration(
                    color: _selectedDifficulty == d ? premium.deepTeal : Colors.white,
                    borderRadius: BorderRadius.circular(premium.tileRadius),
                    border: Border.all(color: _selectedDifficulty == d ? premium.deepTeal : Colors.grey.shade300),
                  ),
                  child: Center(child: Text(d, style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600,
                      color: _selectedDifficulty == d ? Colors.white : premium.deepCharcoal))),
                ),
              ),
            ))).toList()),
          ]))),
          const SizedBox(height: 16),
          PremiumCard(child: Padding(padding: const EdgeInsets.all(20), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Text('Questions', style: GoogleFonts.plusJakartaSans(fontSize: 15, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
              const Spacer(),
              Text('${_questionCount.toInt()}', style: GoogleFonts.plusJakartaSans(fontSize: 20, fontWeight: FontWeight.w700, color: premium.deepTeal)),
            ]),
            SliderTheme(
              data: SliderThemeData(activeTrackColor: premium.deepTeal, thumbColor: premium.deepTeal, inactiveTrackColor: premium.deepTeal.withValues(alpha: 0.15)),
              child: Slider(value: _questionCount, min: 3, max: 15, divisions: 12, onChanged: (v) => setState(() => _questionCount = v)),
            ),
          ]))),
          const SizedBox(height: 24),
          SizedBox(width: double.infinity, height: 52,
            child: ElevatedButton(
              onPressed: _isGenerating ? null : _generateQuiz,
              style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
              child: _isGenerating
                  ? SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: premium.deepCharcoal))
                  : Text('Generate Quiz', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 16)),
            ),
          ),
        ]))),
      ]),
    );
  }

  Widget _buildQuestion(EduBeesPremiumTheme premium) {
    final q = _questions[_currentIndex];
    final options = List<String>.from(q['options'] ?? []);
    final correctIdx = q['correctAnswer'] as int? ?? 0;
    final progress = (_currentIndex + 1) / _questions.length;

    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal,
        title: Text('Question ${_currentIndex + 1} of ${_questions.length}', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, fontSize: 16)),
        actions: [
          Padding(padding: const EdgeInsets.only(right: 16),
            child: Center(child: Text('Score: $_score', style: GoogleFonts.plusJakartaSans(fontSize: 14, fontWeight: FontWeight.w600, color: premium.deepTeal)))),
        ],
      ),
      body: Column(children: [
        Padding(padding: const EdgeInsets.symmetric(horizontal: 24),
          child: ClipRRect(borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(value: progress, backgroundColor: premium.deepTeal.withValues(alpha: 0.12), color: premium.deepTeal, minHeight: 6))),
        Expanded(child: SingleChildScrollView(padding: const EdgeInsets.all(24), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          PremiumCard(child: Padding(padding: const EdgeInsets.all(20),
            child: Text(q['question'] ?? '', style: GoogleFonts.plusJakartaSans(fontSize: 17, fontWeight: FontWeight.w600, color: premium.deepCharcoal, height: 1.5)),
          )).animate().fadeIn(duration: 300.ms),
          const SizedBox(height: 20),
          ...List.generate(options.length, (i) {
            Color bg = Colors.white;
            Color border = Colors.grey.shade300;
            IconData? icon;
            if (_selectedAnswer != null) {
              if (i == correctIdx) { bg = Colors.green.shade50; border = Colors.green; icon = Icons.check_circle_rounded; }
              else if (i == _selectedAnswer) { bg = Colors.red.shade50; border = Colors.red; icon = Icons.cancel_rounded; }
            } else if (_selectedAnswer == i) {
              border = premium.deepTeal;
            }
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: GestureDetector(
                onTap: () => _selectAnswer(i),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 250),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(premium.tileRadius),
                      border: Border.all(color: border, width: 1.5)),
                  child: Row(children: [
                    Container(width: 30, height: 30,
                      decoration: BoxDecoration(shape: BoxShape.circle, color: _selectedAnswer == i || i == correctIdx && _selectedAnswer != null
                          ? border.withValues(alpha: 0.15) : Colors.grey.shade100),
                      child: Center(child: icon != null
                          ? Icon(icon, size: 20, color: border)
                          : Text(String.fromCharCode(65 + i), style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: premium.deepCharcoal))),
                    ),
                    const SizedBox(width: 12),
                    Expanded(child: Text(options[i], style: GoogleFonts.inter(fontSize: 15, color: premium.deepCharcoal, height: 1.4))),
                  ]),
                ),
              ).animate().fadeIn(duration: 250.ms, delay: Duration(milliseconds: 80 * i)).slideX(begin: 0.05, end: 0),
            );
          }),
        ]))),
        if (_selectedAnswer != null)
          Padding(
            padding: EdgeInsets.only(left: 24, right: 24, bottom: MediaQuery.of(context).padding.bottom + 16, top: 8),
            child: SizedBox(width: double.infinity, height: 52,
              child: ElevatedButton(
                onPressed: _nextQuestion,
                style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
                child: Text(_currentIndex + 1 >= _questions.length ? 'See Results' : 'Next Question',
                    style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 16)),
              )),
          ),
      ]),
    );
  }

  Widget _buildResults(EduBeesPremiumTheme premium) {
    final pct = (_score / _questions.length * 100).round();
    return Scaffold(
      backgroundColor: premium.softIvory,
      body: SafeArea(child: Padding(padding: const EdgeInsets.all(24), child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
        Container(width: 100, height: 100,
          decoration: BoxDecoration(shape: BoxShape.circle, color: premium.honeyGold.withValues(alpha: 0.15)),
          child: Center(child: Text('$pct%', style: GoogleFonts.plusJakartaSans(fontSize: 28, fontWeight: FontWeight.w800, color: premium.honeyGold))),
        ).animate().scale(begin: const Offset(0.5, 0.5), end: const Offset(1, 1), duration: 500.ms, curve: Curves.elasticOut),
        const SizedBox(height: 20),
        Text(pct >= 80 ? 'Excellent!' : pct >= 50 ? 'Good effort!' : 'Keep practising!',
            style: GoogleFonts.plusJakartaSans(fontSize: 24, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
        const SizedBox(height: 8),
        Text('You scored $_score out of ${_questions.length}', style: GoogleFonts.inter(fontSize: 15, color: AppColors.textSecondary)),
        const SizedBox(height: 32),
        Row(children: [
          Expanded(child: PremiumCard(child: Padding(padding: const EdgeInsets.all(16), child: Column(children: [
            const Icon(Icons.check_circle_rounded, color: Colors.green, size: 28),
            const SizedBox(height: 6),
            Text('$_score', style: GoogleFonts.plusJakartaSans(fontSize: 22, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
            Text('Correct', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
          ])))),
          const SizedBox(width: 12),
          Expanded(child: PremiumCard(child: Padding(padding: const EdgeInsets.all(16), child: Column(children: [
            const Icon(Icons.cancel_rounded, color: Colors.red, size: 28),
            const SizedBox(height: 6),
            Text('${_questions.length - _score}', style: GoogleFonts.plusJakartaSans(fontSize: 22, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
            Text('Incorrect', style: GoogleFonts.inter(fontSize: 12, color: AppColors.textSecondary)),
          ])))),
        ]),
        const SizedBox(height: 32),
        SizedBox(width: double.infinity, height: 52,
          child: ElevatedButton(
            onPressed: _resetQuiz,
            style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: Text('Try Another Quiz', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 16)),
          )),
        const SizedBox(height: 12),
        TextButton(onPressed: () => Navigator.of(context).pop(),
          child: Text('Back to Home', style: GoogleFonts.inter(color: premium.deepTeal, fontWeight: FontWeight.w600))),
      ]))),
    );
  }
}
