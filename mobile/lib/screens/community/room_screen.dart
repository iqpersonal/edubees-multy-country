import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';

class RoomScreen extends StatefulWidget {
  final String communityId;
  final String roomId;
  final String roomName;
  const RoomScreen({super.key, required this.communityId, required this.roomId, required this.roomName});
  @override
  State<RoomScreen> createState() => _RoomScreenState();
}

class _RoomScreenState extends State<RoomScreen> {
  final _msgController = TextEditingController();
  final _scrollController = ScrollController();
  User? get _user => FirebaseAuth.instance.currentUser;

  CollectionReference get _messagesRef => FirebaseFirestore.instance
      .collection('communities').doc(widget.communityId)
      .collection('rooms').doc(widget.roomId).collection('messages');

  @override
  void dispose() { _msgController.dispose(); _scrollController.dispose(); super.dispose(); }

  Future<void> _send() async {
    final text = _msgController.text.trim();
    if (text.isEmpty || _user == null) return;
    _msgController.clear();
    await _messagesRef.add({
      'roomId': widget.roomId, 'authorId': _user!.uid, 'authorName': _user!.displayName ?? '',
      'authorAvatar': '', 'content': text, 'type': 'text', 'mediaUrl': '',
      'createdAt': FieldValue.serverTimestamp(),
    });
    await FirebaseFirestore.instance.collection('communities').doc(widget.communityId)
        .collection('rooms').doc(widget.roomId)
        .update({'messageCount': FieldValue.increment(1), 'lastMessageAt': FieldValue.serverTimestamp()});
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Row(children: [
          CircleAvatar(radius: 16, backgroundColor: premium.deepTeal.withValues(alpha: 0.3),
            child: Text(widget.roomName.isNotEmpty ? widget.roomName[0].toUpperCase() : '#',
              style: GoogleFonts.plusJakartaSans(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 14))),
          const SizedBox(width: 10),
          Text(widget.roomName, style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, fontSize: 16)),
        ]),
        backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white),
      body: Column(children: [
        Expanded(child: StreamBuilder<QuerySnapshot>(
          stream: _messagesRef.orderBy('createdAt', descending: false).limitToLast(100).snapshots(),
          builder: (ctx, snap) {
            if (!snap.hasData) return Center(child: CircularProgressIndicator(color: premium.deepTeal));
            final msgs = snap.data!.docs;
            if (msgs.isEmpty) return Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
              Icon(Icons.chat_bubble_outline_rounded, size: 48, color: premium.deepTeal.withValues(alpha: 0.3)),
              const SizedBox(height: 12),
              Text('No messages yet', style: GoogleFonts.inter(color: AppColors.textSecondary)),
            ]));
            return ListView.builder(controller: _scrollController, padding: const EdgeInsets.all(16), itemCount: msgs.length,
              itemBuilder: (ctx, i) {
                final msg = msgs[i].data() as Map<String, dynamic>;
                final isMe = msg['authorId'] == _user?.uid;
                return Align(alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
                    decoration: BoxDecoration(
                      color: isMe ? premium.honeyGold : Colors.white,
                      borderRadius: BorderRadius.circular(premium.tileRadius),
                      boxShadow: isMe ? null : [premium.softShadow]),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      if (!isMe) Text(msg['authorName'] ?? '', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: premium.deepTeal)),
                      Text(msg['content'] ?? '', style: GoogleFonts.inter(fontSize: 15, color: premium.deepCharcoal)),
                    ]),
                  ),
                ).animate().fadeIn(duration: 200.ms);
              });
          })),
        Container(
          padding: EdgeInsets.only(left: 24, right: 12, top: 12, bottom: MediaQuery.of(context).padding.bottom + 12),
          decoration: BoxDecoration(color: Colors.white,
            boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 20, offset: const Offset(0, -4))]),
          child: Row(children: [
            Expanded(child: TextField(controller: _msgController, style: GoogleFonts.inter(fontSize: 15),
              decoration: InputDecoration(hintText: 'Type a message...', border: InputBorder.none, hintStyle: GoogleFonts.inter(color: AppColors.textSecondary)),
              onSubmitted: (_) => _send(), textInputAction: TextInputAction.send)),
            GestureDetector(onTap: _send, child: Container(width: 44, height: 44,
              decoration: BoxDecoration(color: premium.honeyGold, borderRadius: BorderRadius.circular(12)),
              child: Icon(Icons.send_rounded, color: premium.deepCharcoal, size: 20))),
          ]),
        ),
      ]),
    );
  }
}
