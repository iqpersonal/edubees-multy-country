import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';

class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  static IconData _getIcon(String type) {
    switch (type) {
      case 'booking': return Icons.event_rounded;
      case 'class': return Icons.school_rounded;
      case 'payment': return Icons.payment_rounded;
      case 'message': return Icons.chat_rounded;
      default: return Icons.notifications_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    final uid = FirebaseAuth.instance.currentUser?.uid;
    if (uid == null) return Scaffold(backgroundColor: premium.softIvory, body: Center(child: Text('Please sign in', style: GoogleFonts.inter())));

    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Notifications', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0,
        foregroundColor: premium.deepCharcoal,
      ),
      body: StreamBuilder<QuerySnapshot>(
        stream: FirebaseFirestore.instance
            .collection('users').doc(uid).collection('notifications')
            .orderBy('createdAt', descending: true).limit(50).snapshots(),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return Center(child: CircularProgressIndicator(color: premium.deepTeal));
          }
          final docs = snapshot.data?.docs ?? [];
          if (docs.isEmpty) {
            return Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
              Icon(Icons.notifications_off_outlined, size: 56, color: AppColors.textSecondary.withValues(alpha: 0.4)),
              const SizedBox(height: 16),
              Text('No notifications', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w600, color: AppColors.textSecondary)),
            ]));
          }
          return ListView.builder(
            padding: const EdgeInsets.fromLTRB(24, 8, 24, 100),
            itemCount: docs.length,
            itemBuilder: (context, index) {
              final data = docs[index].data() as Map<String, dynamic>;
              final type = data['type'] ?? '';
              final title = data['title'] ?? 'Notification';
              final body = data['body'] ?? '';
              final isRead = data['isRead'] == true;
              final createdAt = data['createdAt'] as Timestamp?;
              String timeAgo = '';
              if (createdAt != null) {
                final diff = DateTime.now().difference(createdAt.toDate());
                if (diff.inDays > 0) timeAgo = '${diff.inDays}d ago';
                else if (diff.inHours > 0) timeAgo = '${diff.inHours}h ago';
                else if (diff.inMinutes > 0) timeAgo = '${diff.inMinutes}m ago';
                else timeAgo = 'Just now';
              }
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: PremiumCard(
                  animationIndex: index,
                  onTap: () {
                    if (!isRead) docs[index].reference.update({'isRead': true});
                  },
                  padding: const EdgeInsets.all(16),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Container(
                      width: 42, height: 42,
                      decoration: BoxDecoration(
                        color: isRead ? premium.deepTeal.withValues(alpha: 0.08) : premium.deepTeal.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(_getIcon(type), size: 20, color: premium.deepTeal),
                    ),
                    const SizedBox(width: 14),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Expanded(child: Text(title, style: GoogleFonts.plusJakartaSans(fontSize: 14, fontWeight: isRead ? FontWeight.w500 : FontWeight.w700, color: premium.deepCharcoal))),
                        if (!isRead) Container(
                          width: 8, height: 8,
                          decoration: BoxDecoration(color: premium.deepTeal, shape: BoxShape.circle),
                        ),
                      ]),
                      if (body.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(body, style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary), maxLines: 2, overflow: TextOverflow.ellipsis),
                      ],
                      if (timeAgo.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text(timeAgo, style: GoogleFonts.inter(fontSize: 11, color: AppColors.textSecondary.withValues(alpha: 0.6))),
                      ],
                    ])),
                  ]),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
