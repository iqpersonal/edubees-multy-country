import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';

class ChatScreen extends StatefulWidget {
  final String conversationId;
  final String recipientName;
  const ChatScreen({super.key, required this.conversationId, required this.recipientName});
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _msgController = TextEditingController();
  final _currentUser = FirebaseAuth.instance.currentUser;

  @override
  void dispose() { _msgController.dispose(); super.dispose(); }

  Future<void> _sendMessage() async {
    final text = _msgController.text.trim();
    if (text.isEmpty || _currentUser == null) return;
    _msgController.clear();
    final ref = FirebaseFirestore.instance.collection('directMessages').doc(widget.conversationId);
    await ref.collection('messages').add({
      'senderId': _currentUser.uid,
      'text': text,
      'createdAt': FieldValue.serverTimestamp(),
    });
    await ref.update({
      'lastMessage': text,
      'lastMessageAt': FieldValue.serverTimestamp(),
    });
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        backgroundColor: premium.deepCharcoal,
        foregroundColor: Colors.white,
        title: Row(children: [
          CircleAvatar(radius: 16, backgroundColor: premium.deepTeal.withValues(alpha: 0.3),
            child: Text(widget.recipientName.isNotEmpty ? widget.recipientName[0].toUpperCase() : '?',
                style: GoogleFonts.plusJakartaSans(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 14))),
          const SizedBox(width: 10),
          Text(widget.recipientName, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, fontSize: 16)),
        ]),
      ),
      body: Column(children: [
        Expanded(
          child: StreamBuilder<QuerySnapshot>(
            stream: FirebaseFirestore.instance
                .collection('directMessages').doc(widget.conversationId)
                .collection('messages').orderBy('createdAt').limitToLast(100).snapshots(),
            builder: (context, snapshot) {
              if (snapshot.connectionState == ConnectionState.waiting) {
                return Center(child: CircularProgressIndicator(color: premium.deepTeal));
              }
              final docs = snapshot.data?.docs ?? [];
              if (docs.isEmpty) {
                return Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Icon(Icons.chat_bubble_outline_rounded, size: 48, color: premium.deepTeal.withValues(alpha: 0.3)),
                  const SizedBox(height: 12),
                  Text('No messages yet', style: GoogleFonts.inter(fontSize: 15, color: AppColors.textSecondary)),
                  const SizedBox(height: 4),
                  Text('Say hello!', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
                ]));
              }
              return ListView.builder(
                padding: const EdgeInsets.fromLTRB(24, 12, 24, 12),
                itemCount: docs.length,
                reverse: false,
                itemBuilder: (context, index) {
                  final data = docs[index].data() as Map<String, dynamic>;
                  final isMe = data['senderId'] == _currentUser?.uid;
                  final text = data['text'] ?? '';
                  final ts = data['createdAt'] as Timestamp?;
                  String timeStr = '';
                  if (ts != null) {
                    final dt = ts.toDate();
                    timeStr = '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
                  }
                  return Align(
                    alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
                    child: Container(
                      margin: const EdgeInsets.only(top: 6),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
                      decoration: BoxDecoration(
                        color: isMe ? premium.honeyGold : Colors.white,
                        borderRadius: BorderRadius.circular(premium.tileRadius),
                        boxShadow: isMe ? null : [premium.softShadow],
                      ),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.end, mainAxisSize: MainAxisSize.min, children: [
                        Text(text, style: GoogleFonts.inter(fontSize: 14, color: premium.deepCharcoal, height: 1.4)),
                        if (timeStr.isNotEmpty) ...[
                          const SizedBox(height: 4),
                          Text(timeStr, style: GoogleFonts.inter(fontSize: 11, color: isMe ? premium.deepCharcoal.withValues(alpha: 0.5) : AppColors.textSecondary)),
                        ],
                      ]),
                    ),
                  ).animate().fadeIn(duration: 200.ms);
                },
              );
            },
          ),
        ),
        Container(
          padding: EdgeInsets.only(left: 24, right: 12, top: 12, bottom: MediaQuery.of(context).padding.bottom + 12),
          decoration: BoxDecoration(color: Colors.white,
            boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 20, offset: const Offset(0, -4))]),
          child: Row(children: [
            Expanded(child: TextField(
              controller: _msgController,
              style: GoogleFonts.inter(fontSize: 15),
              decoration: InputDecoration(hintText: 'Type a message...', hintStyle: GoogleFonts.inter(color: AppColors.textSecondary), border: InputBorder.none),
              onSubmitted: (_) => _sendMessage(),
            )),
            GestureDetector(
              onTap: _sendMessage,
              child: Container(width: 44, height: 44,
                decoration: BoxDecoration(color: premium.honeyGold, borderRadius: BorderRadius.circular(12)),
                child: Icon(Icons.send_rounded, color: premium.deepCharcoal, size: 20)),
            ),
          ]),
        ),
      ]),
    );
  }
}
