import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/providers/settings_provider.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/honeycomb_painter.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final _controller = PageController();
  int _currentPage = 0;

  static const _pages = [
    _PageData(
      icon: Icons.school_rounded,
      title: 'Find Expert Tutors',
      description:
          'Browse verified tutors across multiple subjects and curriculums. Read reviews and book instantly.',
    ),
    _PageData(
      icon: Icons.videocam_rounded,
      title: 'Live Video Classes',
      description:
          'Join interactive live classes with HD video and real-time collaboration tools.',
    ),
    _PageData(
      icon: Icons.psychology_rounded,
      title: 'AI-Powered Learning',
      description:
          'Get personalized help from our AI assistant. Take quizzes and track your progress.',
    ),
    _PageData(
      icon: Icons.emoji_events_rounded,
      title: 'Learn. Grow. Thrive.',
      description:
          'Start your learning journey with EduBees today. Your success is our mission.',
    ),
  ];

  void _next() {
    if (_currentPage < _pages.length - 1) {
      _controller.nextPage(
          duration: const Duration(milliseconds: 400), curve: Curves.easeInOut);
    } else {
      _finish();
    }
  }

  void _finish() {
    ref.read(settingsProvider.notifier).setOnboardingSeen();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;

    return Scaffold(
      body: Container(
        decoration: BoxDecoration(gradient: premium.headerGradient),
        child: CustomPaint(
          painter: HoneycombPainter(
            color: premium.honeyGold,
            hexSize: 36,
            opacity: 0.03,
          ),
          child: SafeArea(
            child: Column(
              children: [
                // Skip
                Align(
                  alignment: Alignment.topRight,
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: TextButton(
                      onPressed: _finish,
                      child: Text(
                        _currentPage == _pages.length - 1 ? '' : 'Skip',
                        style: GoogleFonts.inter(
                          color: Colors.white.withValues(alpha: 0.7),
                          fontSize: 16,
                        ),
                      ),
                    ),
                  ),
                ),

                // Pages
                Expanded(
                  child: PageView.builder(
                    controller: _controller,
                    itemCount: _pages.length,
                    onPageChanged: (i) => setState(() => _currentPage = i),
                    itemBuilder: (context, index) {
                      final page = _pages[index];
                      return Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 40),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Container(
                              width: 140,
                              height: 140,
                              decoration: BoxDecoration(
                                color: premium.honeyGold.withValues(alpha: 0.15),
                                shape: BoxShape.circle,
                              ),
                              child: Icon(page.icon,
                                  size: 72, color: premium.honeyGold),
                            )
                                .animate(key: ValueKey(index))
                                .fadeIn(duration: 500.ms)
                                .scale(
                                  begin: const Offset(0.8, 0.8),
                                  end: const Offset(1, 1),
                                  duration: 500.ms,
                                  curve: Curves.easeOutBack,
                                ),
                            const SizedBox(height: 48),
                            Text(
                              page.title,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 28,
                                fontWeight: FontWeight.w700,
                                color: Colors.white,
                                letterSpacing: -0.01,
                              ),
                              textAlign: TextAlign.center,
                            )
                                .animate(key: const ValueKey('t_'))
                                .fadeIn(delay: 200.ms, duration: 500.ms)
                                .slideY(begin: 0.1, end: 0, duration: 500.ms),
                            const SizedBox(height: 16),
                            Text(
                              page.description,
                              style: GoogleFonts.inter(
                                fontSize: 16,
                                color: Colors.white.withValues(alpha: 0.7),
                                height: 1.5,
                              ),
                              textAlign: TextAlign.center,
                            )
                                .animate(key: const ValueKey('d_'))
                                .fadeIn(delay: 400.ms, duration: 500.ms)
                                .slideY(begin: 0.1, end: 0, duration: 500.ms),
                          ],
                        ),
                      );
                    },
                  ),
                ),

                // Dots
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 24),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                      _pages.length,
                      (i) => AnimatedContainer(
                        duration: const Duration(milliseconds: 300),
                        margin: const EdgeInsets.symmetric(horizontal: 4),
                        width: i == _currentPage ? 32 : 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: i == _currentPage
                              ? premium.honeyGold
                              : Colors.white.withValues(alpha: 0.3),
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                    ),
                  ),
                ),

                // Button
                Padding(
                  padding: const EdgeInsets.fromLTRB(24, 0, 24, 32),
                  child: SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _next,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: premium.honeyGold,
                        foregroundColor: premium.deepCharcoal,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                        elevation: 0,
                      ),
                      child: Text(
                        _currentPage == _pages.length - 1
                            ? 'Get Started'
                            : 'Next',
                        style: GoogleFonts.inter(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _PageData {
  final IconData icon;
  final String title;
  final String description;

  const _PageData({
    required this.icon,
    required this.title,
    required this.description,
  });
}
