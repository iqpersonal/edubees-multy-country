import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:agora_rtc_engine/agora_rtc_engine.dart';
import '../../core/theme/premium_theme.dart';

class WorkshopLiveScreen extends ConsumerStatefulWidget {
  final String workshopId;
  const WorkshopLiveScreen({super.key, required this.workshopId});
  @override
  ConsumerState<WorkshopLiveScreen> createState() => _WorkshopLiveScreenState();
}

class _WorkshopLiveScreenState extends ConsumerState<WorkshopLiveScreen> {
  RtcEngine? _engine;
  bool _joined = false;
  bool _loading = true;
  String _role = 'audience';
  String? _channelName;
  String? _token;
  String? _appId;
  int? _remoteUid;
  bool _muted = false;
  bool _videoOff = false;

  @override
  void initState() { super.initState(); _joinSession(); }

  Future<void> _joinSession() async {
    // TODO: POST /workshops/:id/join or /workshops/:id/go-live based on user role
    await Future.delayed(const Duration(milliseconds: 500));
    setState(() => _loading = false);
    if (_appId != null && _token != null && _channelName != null) await _initAgora();
  }

  Future<void> _initAgora() async {
    _engine = createAgoraRtcEngine();
    await _engine!.initialize(RtcEngineContext(appId: _appId!));
    _engine!.registerEventHandler(RtcEngineEventHandler(
      onJoinChannelSuccess: (connection, elapsed) => setState(() => _joined = true),
      onUserJoined: (connection, remoteUid, elapsed) => setState(() => _remoteUid = remoteUid),
      onUserOffline: (connection, remoteUid, reason) => setState(() => _remoteUid = null),
    ));
    if (_role == 'host') {
      await _engine!.setChannelProfile(ChannelProfileType.channelProfileLiveBroadcasting);
      await _engine!.setClientRole(role: ClientRoleType.clientRoleBroadcaster);
      await _engine!.enableVideo();
      await _engine!.startPreview();
    } else {
      await _engine!.setChannelProfile(ChannelProfileType.channelProfileLiveBroadcasting);
      await _engine!.setClientRole(role: ClientRoleType.clientRoleAudience);
    }
    await _engine!.joinChannel(token: _token!, channelId: _channelName!, uid: 0, options: const ChannelMediaOptions());
  }

  Future<void> _endSession() async {
    // TODO: POST /workshops/:id/end
    await _engine?.leaveChannel();
    await _engine?.release();
    if (mounted) context.pop();
  }

  @override
  void dispose() { _engine?.leaveChannel(); _engine?.release(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    if (_loading) return Scaffold(backgroundColor: Colors.black, body: Center(child: CircularProgressIndicator(color: premium.deepTeal)));

    return Scaffold(
      backgroundColor: Colors.black,
      body: SafeArea(child: Stack(children: [
        // Video area
        if (_role == 'host')
          Center(child: _joined
              ? AgoraVideoView(controller: VideoViewController(rtcEngine: _engine!, canvas: const VideoCanvas(uid: 0)))
              : Text('Connecting...', style: GoogleFonts.inter(color: Colors.white)))
        else
          Center(child: _remoteUid != null
              ? AgoraVideoView(controller: VideoViewController.remote(rtcEngine: _engine!,
                  canvas: VideoCanvas(uid: _remoteUid!), connection: RtcConnection(channelId: _channelName!)))
              : Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Icon(Icons.live_tv, size: 64, color: Colors.white.withValues(alpha: 0.3)),
                  const SizedBox(height: 16),
                  Text('Waiting for host to start...', style: GoogleFonts.inter(fontSize: 16, color: Colors.white70)),
                ])),
        // Top bar
        Positioned(top: 8, left: 8, right: 8, child: Row(children: [
          IconButton(icon: const Icon(Icons.arrow_back, color: Colors.white), onPressed: () => context.pop()),
          Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(color: Colors.red, borderRadius: BorderRadius.circular(6)),
            child: Text('LIVE', style: GoogleFonts.plusJakartaSans(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12))),
          const Spacer(),
          // Connection indicator
          Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(20)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Container(width: 8, height: 8, decoration: BoxDecoration(shape: BoxShape.circle, color: _joined ? Colors.green : premium.honeyGold)),
              const SizedBox(width: 6),
              Text(_joined ? 'Connected' : 'Joining...', style: GoogleFonts.inter(color: Colors.white, fontSize: 11)),
            ])),
        ])),
        // Bottom controls
        Positioned(bottom: 16, left: 16, right: 16, child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          if (_role == 'host') ...[
            _ControlButton(icon: _muted ? Icons.mic_off : Icons.mic, label: _muted ? 'Unmute' : 'Mute',
              onTap: () { _engine?.muteLocalAudioStream(!_muted); setState(() => _muted = !_muted); }),
            const SizedBox(width: 16),
            _ControlButton(icon: _videoOff ? Icons.videocam_off : Icons.videocam, label: _videoOff ? 'Camera On' : 'Camera Off',
              onTap: () { _engine?.muteLocalVideoStream(!_videoOff); setState(() => _videoOff = !_videoOff); }),
            const SizedBox(width: 16),
            _ControlButton(icon: Icons.cameraswitch, label: 'Flip', onTap: () => _engine?.switchCamera()),
            const SizedBox(width: 16),
            _ControlButton(icon: Icons.stop_circle, label: 'End', color: Colors.red, onTap: _endSession),
          ] else ...[
            _ControlButton(icon: Icons.exit_to_app, label: 'Leave', color: Colors.red,
              onTap: () async { await _engine?.leaveChannel(); if (mounted) context.pop(); }),
          ],
        ])),
      ])),
    );
  }
}

class _ControlButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final Color color;
  const _ControlButton({required this.icon, required this.label, required this.onTap, this.color = Colors.white});
  @override
  Widget build(BuildContext context) {
    return GestureDetector(onTap: onTap, child: Column(mainAxisSize: MainAxisSize.min, children: [
      Container(padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: color.withValues(alpha: 0.2), shape: BoxShape.circle, border: Border.all(color: color.withValues(alpha: 0.3))),
        child: Icon(icon, color: color, size: 24)),
      const SizedBox(height: 4),
      Text(label, style: GoogleFonts.inter(color: color, fontSize: 11)),
    ]));
  }
}
