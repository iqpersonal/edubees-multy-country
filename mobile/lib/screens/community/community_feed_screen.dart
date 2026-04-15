import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../widgets/common/premium_card.dart';

class CommunityFeedScreen extends StatefulWidget {
  final String communityId;
  const CommunityFeedScreen({super.key, required this.communityId});
  @override
  State<CommunityFeedScreen> createState() => _CommunityFeedScreenState();
}

class _CommunityFeedScreenState extends State<CommunityFeedScreen> with SingleTickerProviderStateMixin {
  Map<String, dynamic>? _community;
  List<Map<String, dynamic>> _posts = [];
  Map<String, dynamic>? _membership;
  bool _loading = true;
  late TabController _tabController;
  final _postController = TextEditingController();

  User? get _user => FirebaseAuth.instance.currentUser;
  String get _cid => widget.communityId;
  CollectionReference get _postsRef => FirebaseFirestore.instance.collection('communities').doc(_cid).collection('posts');

  @override
  void initState() { super.initState(); _tabController = TabController(length: 2, vsync: this); _load(); }
  @override
  void dispose() { _tabController.dispose(); _postController.dispose(); super.dispose(); }

  Future<void> _load() async {
    try {
      final db = FirebaseFirestore.instance;
      final comDoc = await db.collection('communities').doc(_cid).get();
      if (!comDoc.exists) return;
      setState(() => _community = {'id': comDoc.id, ...comDoc.data()!});
      if (_user != null) {
        final memDoc = await db.collection('communities').doc(_cid).collection('members').doc(_user!.uid).get();
        if (memDoc.exists) setState(() => _membership = {'id': memDoc.id, ...memDoc.data()!});
      }
      await _loadPosts();
      setState(() => _loading = false);
    } catch (e) { setState(() => _loading = false); }
  }

  Future<void> _loadPosts() async {
    final snap = await _postsRef.orderBy('isPinned', descending: true).orderBy('createdAt', descending: true).limit(30).get();
    setState(() => _posts = snap.docs.map((d) => {'id': d.id, ...(d.data() as Map<String, dynamic>)}).toList());
  }

  Future<void> _join() async {
    if (_user == null) return;
    final db = FirebaseFirestore.instance;
    await db.collection('communities').doc(_cid).collection('members').doc(_user!.uid).set({
      'userId': _user!.uid, 'communityId': _cid, 'displayName': _user!.displayName ?? '',
      'avatar': '', 'role': 'member', 'joinedAt': FieldValue.serverTimestamp(),
    });
    await db.collection('communities').doc(_cid).update({'memberCount': FieldValue.increment(1)});
    setState(() { _membership = {'role': 'member'}; _community!['memberCount'] = (_community!['memberCount'] ?? 0) + 1; });
  }

  Future<void> _createPost() async {
    final text = _postController.text.trim();
    if (text.isEmpty || _user == null) return;
    await _postsRef.add({
      'communityId': _cid, 'authorId': _user!.uid, 'authorName': _user!.displayName ?? '',
      'authorAvatar': '', 'content': text, 'type': 'text', 'mediaUrl': '',
      'pollOptions': [], 'likesCount': 0, 'commentsCount': 0, 'isPinned': false,
      'createdAt': FieldValue.serverTimestamp(), 'updatedAt': FieldValue.serverTimestamp(),
    });
    await FirebaseFirestore.instance.collection('communities').doc(_cid).update({'postCount': FieldValue.increment(1)});
    _postController.clear();
    await _loadPosts();
  }

  Future<void> _likePost(String postId) async {
    if (_user == null) return;
    final likeRef = _postsRef.doc(postId).collection('likes').doc(_user!.uid);
    final likeDoc = await likeRef.get();
    if (likeDoc.exists) {
      await likeRef.delete();
      await _postsRef.doc(postId).update({'likesCount': FieldValue.increment(-1)});
    } else {
      await likeRef.set({'userId': _user!.uid, 'createdAt': FieldValue.serverTimestamp()});
      await _postsRef.doc(postId).update({'likesCount': FieldValue.increment(1)});
    }
    await _loadPosts();
  }

  String _formatTime(dynamic ts) {
    if (ts == null) return '';
    final date = ts is Timestamp ? ts.toDate() : DateTime.now();
    final diff = DateTime.now().difference(date);
    if (diff.inMinutes < 1) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    return '${date.day}/${date.month}/${date.year}';
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    if (_loading) return Scaffold(backgroundColor: premium.softIvory, body: Center(child: CircularProgressIndicator(color: premium.deepTeal)));
    if (_community == null) return Scaffold(backgroundColor: premium.softIvory, body: Center(child: Text('Community not found', style: GoogleFonts.inter(color: AppColors.textSecondary))));
    final c = _community!;

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: NestedScrollView(
        headerSliverBuilder: (ctx, inner) => [
          SliverAppBar(expandedHeight: 160, pinned: true, backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
            flexibleSpace: FlexibleSpaceBar(
              title: Text(c['name'] ?? '', style: GoogleFonts.plusJakartaSans(fontSize: 15, fontWeight: FontWeight.w600), maxLines: 1, overflow: TextOverflow.ellipsis),
              background: Container(
                decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [premium.deepCharcoal, premium.deepTeal])),
                child: Stack(children: [
                  Positioned.fill(child: CustomPaint(painter: HoneycombPainter(color: Colors.white.withValues(alpha: 0.06), hexSize: 30))),
                  Padding(padding: const EdgeInsets.fromLTRB(20, 80, 20, 50), child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.end, children: [
                    Row(children: [
                      Text('${c['memberCount'] ?? 0} members', style: GoogleFonts.inter(fontSize: 12, color: Colors.white70)),
                      const SizedBox(width: 16),
                      Text('${c['postCount'] ?? 0} posts', style: GoogleFonts.inter(fontSize: 12, color: Colors.white70)),
                      if (c['type'] == 'paid') ...[const SizedBox(width: 16), Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(color: premium.honeyGold.withValues(alpha: 0.25), borderRadius: BorderRadius.circular(12)),
                        child: Text('${c['price']} ${c['currency']}', style: GoogleFonts.inter(fontSize: 10, color: premium.honeyGold, fontWeight: FontWeight.w600)))],
                    ]),
                  ])),
                ]),
              ),
            ),
            actions: [
              if (_membership == null && _user != null)
                Padding(padding: const EdgeInsets.only(right: 8), child: TextButton(onPressed: _join,
                  style: TextButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)), padding: const EdgeInsets.symmetric(horizontal: 16)),
                  child: Text('Join', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)))),
            ],
            bottom: TabBar(controller: _tabController, indicatorColor: premium.honeyGold, labelColor: Colors.white, unselectedLabelColor: Colors.white60,
              labelStyle: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600), tabs: const [Tab(text: 'Feed'), Tab(text: 'About')]),
          ),
        ],
        body: TabBarView(controller: _tabController, children: [
          // Feed Tab
          RefreshIndicator(onRefresh: _loadPosts, child: ListView(padding: const EdgeInsets.all(16), children: [
            if (_membership != null) _buildPostComposer(premium),
            if (_posts.isEmpty) Padding(padding: const EdgeInsets.only(top: 60), child: Center(child: Column(children: [
              Icon(Icons.article_outlined, size: 48, color: premium.deepTeal.withValues(alpha: 0.3)),
              const SizedBox(height: 8),
              Text('No posts yet', style: GoogleFonts.inter(color: AppColors.textSecondary))])))
            else ..._posts.map((p) => _buildPostCard(premium, p)),
          ])),
          // About Tab
          ListView(padding: const EdgeInsets.all(16), children: [
            if ((c['description'] ?? '').isNotEmpty) ...[
              Text('About', style: GoogleFonts.plusJakartaSans(fontSize: 18, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
              const SizedBox(height: 8),
              PremiumCard(child: Padding(padding: const EdgeInsets.all(16),
                child: Text(c['description'], style: GoogleFonts.inter(fontSize: 15, color: premium.deepCharcoal, height: 1.5)))),
              const SizedBox(height: 24),
            ],
            Row(children: [
              Icon(Icons.person_outline, size: 16, color: AppColors.textSecondary),
              const SizedBox(width: 4),
              Text('Created by ${c['creatorName'] ?? ''}', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
            ]),
            if (_membership != null) ...[const SizedBox(height: 16), Row(children: [
              Icon(Icons.badge_outlined, size: 16, color: AppColors.textSecondary),
              const SizedBox(width: 4),
              Text('Your role: ${_membership!['role']}', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary)),
            ])],
          ]),
        ]),
      ),
    );
  }

  Widget _buildPostComposer(EduBeesPremiumTheme premium) {
    return Padding(padding: const EdgeInsets.only(bottom: 16), child: PremiumCard(
      child: Padding(padding: const EdgeInsets.all(16), child: Row(children: [
        Expanded(child: TextField(controller: _postController, style: GoogleFonts.inter(),
          decoration: InputDecoration(hintText: 'Share something...', border: InputBorder.none, hintStyle: GoogleFonts.inter(color: AppColors.textSecondary)), maxLines: null)),
        const SizedBox(width: 8),
        GestureDetector(onTap: _createPost, child: Container(width: 40, height: 40,
          decoration: BoxDecoration(color: premium.honeyGold, borderRadius: BorderRadius.circular(10)),
          child: Icon(Icons.send_rounded, color: premium.deepCharcoal, size: 18))),
      ]))));
  }

  Widget _buildPostCard(EduBeesPremiumTheme premium, Map<String, dynamic> post) {
    final timeAgo = _formatTime(post['createdAt']);
    return Padding(padding: const EdgeInsets.only(bottom: 12), child: PremiumCard(
      child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          CircleAvatar(radius: 18, backgroundColor: premium.deepTeal,
            child: Text((post['authorName'] ?? '?')[0].toUpperCase(), style: GoogleFonts.plusJakartaSans(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 14))),
          const SizedBox(width: 10),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(post['authorName'] ?? '', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600, fontSize: 14, color: premium.deepCharcoal)),
            Text(timeAgo, style: GoogleFonts.inter(fontSize: 11, color: AppColors.textSecondary)),
          ])),
          if (post['isPinned'] == true) Icon(Icons.push_pin, size: 14, color: premium.honeyGold),
        ]),
        const SizedBox(height: 10),
        Text(post['content'] ?? '', style: GoogleFonts.inter(fontSize: 15, height: 1.5, color: premium.deepCharcoal)),
        const SizedBox(height: 12),
        Row(children: [
          InkWell(onTap: () => _likePost(post['id']), child: Row(children: [
            Icon(Icons.favorite_border, size: 18, color: AppColors.textSecondary), const SizedBox(width: 4),
            Text('${post['likesCount'] ?? 0}', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary))])),
          const SizedBox(width: 20),
          Row(children: [
            Icon(Icons.chat_bubble_outline, size: 18, color: AppColors.textSecondary), const SizedBox(width: 4),
            Text('${post['commentsCount'] ?? 0}', style: GoogleFonts.inter(fontSize: 13, color: AppColors.textSecondary))]),
        ]),
      ]))
    )).animate().fadeIn(duration: 250.ms);
  }
}
