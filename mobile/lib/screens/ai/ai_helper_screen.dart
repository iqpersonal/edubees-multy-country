import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../core/providers/auth_provider.dart';

class AiHelperScreen extends ConsumerStatefulWidget {
  const AiHelperScreen({super.key});
  @override
  ConsumerState<AiHelperScreen> createState() => _AiHelperScreenState();
}

class _AiHelperScreenState extends ConsumerState<AiHelperScreen> {
  final _controller = TextEditingController();
  final _scrollController = ScrollController();
  final List<_ChatMessage> _messages = [];
  bool _isLoading = false;

  @override
  void dispose() { _controller.dispose(); _scrollController.dispose(); super.dispose(); }

  Future<void> _sendMessage() async {
    final text = _controller.text.trim();
    if (text.isEmpty) return;
    _controller.clear();
    setState(() { _messages.add(_ChatMessage(text: text, isUser: true)); _isLoading = true; });
    _scrollToBottom();
    try {
      final api = ref.read(apiServiceProvider);
      final response = await api.post('/ai/chat', data: {'message': text});
      final reply = response.data?['reply'] ?? response.data?['response'] ?? 'No response';
      setState(() { _messages.add(_ChatMessage(text: reply.toString(), isUser: false)); _isLoading = false; });
    } catch (e) {
      setState(() { _messages.add(_ChatMessage(text: 'Sorry, something went wrong.', isUser: false)); _isLoading = false; });
    }
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(_scrollController.position.maxScrollExtent, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('AI Homework Helper', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0,
        foregroundColor: premium.deepCharcoal,
      ),
      body: Column(children: [
        Expanded(
          child: _messages.isEmpty
              ? Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Icon(Icons.psychology_rounded, size: 56, color: premium.deepTeal.withValues(alpha: 0.3)),
                  const SizedBox(height: 16),
                  Text('Ask me anything!', style: GoogleFonts.plusJakartaSans(fontSize: 20, fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
                  const SizedBox(height: 8),
                  Text('I can help with homework, explain concepts,\nand answer questions.', textAlign: TextAlign.center,
                      style: GoogleFonts.inter(fontSize: 14, color: AppColors.textSecondary)),
                  const SizedBox(height: 24),
                  Wrap(spacing: 8, runSpacing: 8, alignment: WrapAlignment.center, children: [
                    _SuggestionChip(label: 'Explain photosynthesis', onTap: () { _controller.text = 'Explain photosynthesis'; _sendMessage(); }),
                    _SuggestionChip(label: 'Solve x^2 + 5x + 6 = 0', onTap: () { _controller.text = 'Solve x^2 + 5x + 6 = 0'; _sendMessage(); }),
                    _SuggestionChip(label: 'What is gravity?', onTap: () { _controller.text = 'What is gravity?'; _sendMessage(); }),
                  ]),
                ]))
              : ListView.builder(
                  controller: _scrollController,
                  padding: const EdgeInsets.fromLTRB(24, 16, 24, 16),
                  itemCount: _messages.length + (_isLoading ? 1 : 0),
                  itemBuilder: (context, index) {
                    if (index == _messages.length) {
                      return Align(
                        alignment: Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(top: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(premium.tileRadius), boxShadow: [premium.softShadow]),
                          child: Row(mainAxisSize: MainAxisSize.min, children: [
                            SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: premium.deepTeal)),
                            const SizedBox(width: 10),
                            Text('Thinking...', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
                          ]),
                        ),
                      );
                    }
                    final msg = _messages[index];
                    return _MessageBubble(message: msg, index: index);
                  },
                ),
        ),
        Container(
          padding: EdgeInsets.only(left: 24, right: 12, top: 12, bottom: MediaQuery.of(context).padding.bottom + 12),
          decoration: BoxDecoration(
            color: Colors.white,
            boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 20, offset: const Offset(0, -4))],
          ),
          child: Row(children: [
            Expanded(
              child: TextField(
                controller: _controller,
                style: GoogleFonts.inter(fontSize: 15),
                decoration: InputDecoration(
                  hintText: 'Type your question...', hintStyle: GoogleFonts.inter(color: AppColors.textSecondary),
                  border: InputBorder.none,
                ),
                onSubmitted: (_) => _sendMessage(),
              ),
            ),
            GestureDetector(
              onTap: _sendMessage,
              child: Container(
                width: 44, height: 44,
                decoration: BoxDecoration(color: premium.honeyGold, borderRadius: BorderRadius.circular(12)),
                child: Icon(Icons.send_rounded, color: premium.deepCharcoal, size: 20),
              ),
            ),
          ]),
        ),
      ]),
    );
  }
}

class _ChatMessage {
  final String text;
  final bool isUser;
  _ChatMessage({required this.text, required this.isUser});
}

class _MessageBubble extends StatelessWidget {
  final _ChatMessage message;
  final int index;
  const _MessageBubble({required this.message, required this.index});
  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Align(
      alignment: message.isUser ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(top: 10),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
        decoration: BoxDecoration(
          color: message.isUser ? premium.honeyGold : Colors.white,
          borderRadius: BorderRadius.circular(premium.tileRadius),
          boxShadow: message.isUser ? null : [premium.softShadow],
        ),
        child: Text(message.text,
            style: GoogleFonts.inter(fontSize: 14, color: message.isUser ? premium.deepCharcoal : premium.deepCharcoal, height: 1.5)),
      ),
    ).animate().fadeIn(duration: 300.ms).slideY(begin: 0.1, end: 0, duration: 300.ms);
  }
}

class _SuggestionChip extends StatelessWidget {
  final String label;
  final VoidCallback onTap;
  const _SuggestionChip({required this.label, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          border: Border.all(color: premium.deepTeal.withValues(alpha: 0.3)),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(label, style: GoogleFonts.inter(fontSize: 13, color: premium.deepTeal, fontWeight: FontWeight.w500)),
      ),
    );
  }
}
