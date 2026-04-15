import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:agora_rtc_engine/agora_rtc_engine.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../core/services/api_service.dart';
import '../../core/services/auth_service.dart';

class ClassroomScreen extends StatefulWidget {
  final String bookingId;
  const ClassroomScreen({super.key, required this.bookingId});
  @override
  State<ClassroomScreen> createState() => _ClassroomScreenState();
}

class _ClassroomScreenState extends State<ClassroomScreen> {
  late RtcEngine _engine;
  bool _isJoined = false;
  bool _isLoading = true;
  bool _isMuted = false;
  bool _isVideoOff = false;
  int? _remoteUid;
  Map<String, dynamic>? _booking;
  String? _error;

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    try {
      await [Permission.camera, Permission.microphone].request();
      final doc = await FirebaseFirestore.instance.collection('bookings').doc(widget.bookingId).get();
      if (!doc.exists) { setState(() { _error = 'Booking not found'; _isLoading = false; }); return; }
      _booking = doc.data();
      final apiService = ApiService(AuthService());
      final response = await apiService.get('/classes/${widget.bookingId}/join');
      final appId = response.data?['appId'] as String?;
      final token = response.data?['token'] as String?;
      final uid = response.data?['uid'] as int?;
      if (appId == null || appId.isEmpty) { setState(() { _error = 'Failed to get classroom credentials'; _isLoading = false; }); return; }
      _engine = createAgoraRtcEngine();
      await _engine.initialize(RtcEngineContext(appId: appId));
      _engine.registerEventHandler(RtcEngineEventHandler(
        onJoinChannelSuccess: (connection, elapsed) { setState(() => _isJoined = true); },
        onUserJoined: (connection, remoteUid, elapsed) { setState(() => _remoteUid = remoteUid); },
        onUserOffline: (connection, remoteUid, reason) { setState(() => _remoteUid = null); },
        onError: (err, msg) { debugPrint('Agora error: $err - $msg'); },
      ));
      await _engine.enableVideo();
      await _engine.startPreview();
      await _engine.joinChannel(
        token: token ?? '', channelId: widget.bookingId, uid: uid ?? 0,
        options: const ChannelMediaOptions(clientRoleType: ClientRoleType.clientRoleBroadcaster, channelProfile: ChannelProfileType.channelProfileCommunication),
      );
    } catch (e) {
      setState(() { _error = 'Failed to join classroom: $e'; _isLoading = false; });
    }
  }

  Future<void> _toggleMute() async { setState(() => _isMuted = !_isMuted); await _engine.muteLocalAudioStream(_isMuted); }
  Future<void> _toggleVideo() async { setState(() => _isVideoOff = !_isVideoOff); await _engine.muteLocalVideoStream(_isVideoOff); }
  Future<void> _leave() async { await _engine.leaveChannel(); await _engine.release(); if (mounted) Navigator.of(context).pop(); }

  @override
  void dispose() {
    if (_isJoined) { _engine.leaveChannel(); _engine.release(); }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    if (_error != null) {
      return Scaffold(
        backgroundColor: premium.softIvory,
        appBar: AppBar(title: Text('Classroom', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)), backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal),
        body: Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          const Icon(Icons.error_outline_rounded, size: 64, color: AppColors.error),
          const SizedBox(height: 16),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 32), child: Text(_error!, textAlign: TextAlign.center, style: GoogleFonts.inter(color: AppColors.textSecondary))),
          const SizedBox(height: 24),
          ElevatedButton(
            onPressed: () => Navigator.of(context).pop(),
            style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal, elevation: 0, padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
            child: Text('Go Back', style: GoogleFonts.inter(fontWeight: FontWeight.w600)),
          ),
        ])),
      );
    }
    if (_isLoading) {
      return Scaffold(
        backgroundColor: premium.deepCharcoal,
        body: Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          CircularProgressIndicator(color: premium.honeyGold),
          const SizedBox(height: 16),
          Text('Joining classroom...', style: GoogleFonts.inter(color: Colors.white70)),
        ])),
      );
    }
    return Scaffold(
      backgroundColor: Colors.black,
      body: SafeArea(
        child: Stack(children: [
          if (_remoteUid != null)
            AgoraVideoView(controller: VideoViewController.remote(rtcEngine: _engine, canvas: VideoCanvas(uid: _remoteUid!), connection: RtcConnection(channelId: widget.bookingId)))
          else
            Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
              Icon(Icons.person_outline_rounded, size: 80, color: Colors.white.withValues(alpha: 0.2)),
              const SizedBox(height: 16),
              Text('Waiting for the other participant...', style: GoogleFonts.inter(color: Colors.white54)),
            ])),
          Positioned(
            top: 16, right: 16,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(premium.tileRadius),
              child: SizedBox(width: 120, height: 160,
                child: _isVideoOff
                    ? Container(color: premium.deepCharcoal, child: const Icon(Icons.videocam_off_rounded, color: Colors.white54))
                    : AgoraVideoView(controller: VideoViewController(rtcEngine: _engine, canvas: const VideoCanvas(uid: 0))),
              ),
            ),
          ),
          Positioned(
            top: 16, left: 16,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: Colors.black.withValues(alpha: 0.6),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
              ),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Container(width: 8, height: 8, decoration: BoxDecoration(color: _isJoined ? AppColors.success : premium.honeyGold, shape: BoxShape.circle)),
                const SizedBox(width: 8),
                Text(_isJoined ? 'Connected' : 'Connecting...', style: GoogleFonts.inter(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w500)),
              ]),
            ),
          ),
          Positioned(
            bottom: 32, left: 0, right: 0,
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              _ControlButton(icon: _isMuted ? Icons.mic_off_rounded : Icons.mic_rounded, color: _isMuted ? AppColors.error : Colors.white.withValues(alpha: 0.15), onTap: _toggleMute),
              const SizedBox(width: 20),
              _ControlButton(icon: Icons.call_end_rounded, color: AppColors.error, size: 64, onTap: _leave),
              const SizedBox(width: 20),
              _ControlButton(icon: _isVideoOff ? Icons.videocam_off_rounded : Icons.videocam_rounded, color: _isVideoOff ? AppColors.error : Colors.white.withValues(alpha: 0.15), onTap: _toggleVideo),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _ControlButton extends StatelessWidget {
  final IconData icon;
  final Color color;
  final double size;
  final VoidCallback onTap;
  const _ControlButton({required this.icon, required this.color, required this.onTap, this.size = 52});
  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(width: size, height: size,
        decoration: BoxDecoration(color: color, shape: BoxShape.circle, border: Border.all(color: Colors.white.withValues(alpha: 0.1))),
        child: Icon(icon, color: Colors.white, size: size * 0.45),
      ),
    );
  }
}
