import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';
import '../../widgets/common/honeycomb_painter.dart';
import '../../core/providers/auth_provider.dart';

class ProductDetailScreen extends ConsumerStatefulWidget {
  final String productId;
  const ProductDetailScreen({super.key, required this.productId});
  @override
  ConsumerState<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen> {
  Map<String, dynamic>? _product;
  bool _loading = true;
  bool _purchasing = false;
  bool _downloading = false;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final api = ref.read(apiServiceProvider);
      final res = await api.get('/products/${widget.productId}');
      if (res.statusCode == 200) {
        setState(() => _product = res.data is Map<String, dynamic> ? res.data : null);
      }
    } catch (_) {}
    setState(() => _loading = false);
  }

  Future<void> _purchase() async {
    setState(() => _purchasing = true);
    try {
      final api = ref.read(apiServiceProvider);
      final res = await api.post('/products/${widget.productId}/purchase');
      if (res.statusCode == 201 || res.statusCode == 409) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text(res.statusCode == 201 ? 'Purchase successful!' : 'Already purchased', style: GoogleFonts.inter(color: Colors.white)),
            backgroundColor: Colors.green, behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8))));
        }
        _load();
      } else {
        if (mounted) {
          final err = res.data;
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err?['error'] ?? 'Purchase failed')));
        }
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Purchase failed')));
      }
    }
    setState(() => _purchasing = false);
  }

  Future<void> _download() async {
    setState(() => _downloading = true);
    try {
      final api = ref.read(apiServiceProvider);
      final res = await api.get('/products/${widget.productId}/download');
      if (res.statusCode == 200) {
        final data = res.data;
        final url = data?['downloadUrl'];
        if (url != null && await canLaunchUrl(Uri.parse(url))) {
          await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
        }
      } else {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Download failed')));
        }
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Download failed')));
      }
    }
    setState(() => _downloading = false);
  }

  String _fileIcon(String? type) {
    switch (type) {
      case 'pdf': return '\ud83d\udcc4';
      case 'epub': return '\ud83d\udcda';
      case 'mp3': return '\ud83c\udfb5';
      case 'mp4': return '\ud83c\udfac';
      case 'zip': return '\ud83d\udce6';
      case 'psd': case 'ai': case 'sketch': case 'fig': return '\ud83c\udfa8';
      default: return '\ud83d\udcc1';
    }
  }

  String _formatSize(dynamic bytes) {
    if (bytes == null || bytes == 0) return '';
    final mb = (bytes as num) / (1024 * 1024);
    return mb >= 1 ? '${mb.toStringAsFixed(1)} MB' : '${(bytes / 1024).toStringAsFixed(0)} KB';
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;

    if (_loading) {
      return Scaffold(backgroundColor: premium.softIvory,
        body: Center(child: CircularProgressIndicator(color: premium.deepTeal)));
    }
    if (_product == null) {
      return Scaffold(backgroundColor: premium.softIvory,
        appBar: AppBar(backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal),
        body: Center(child: Text('Product not found', style: GoogleFonts.inter(color: AppColors.textSecondary))));
    }

    final p = _product!;
    final purchased = p['purchased'] == true;
    final isFree = p['price'] == 0;

    return Scaffold(
      backgroundColor: premium.softIvory,
      body: CustomScrollView(slivers: [
        SliverAppBar(expandedHeight: 260, pinned: true,
          backgroundColor: premium.deepCharcoal, foregroundColor: Colors.white,
          flexibleSpace: FlexibleSpaceBar(
            background: (p['coverImage'] ?? '').toString().isNotEmpty
                ? Image.network(p['coverImage'], fit: BoxFit.cover)
                : Container(
                    decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight,
                      colors: [premium.deepCharcoal, premium.deepTeal])),
                    child: Stack(children: [
                      CustomPaint(painter: HoneycombPainter(color: Colors.white.withValues(alpha: 0.04)), size: Size.infinite),
                      Center(child: Text(_fileIcon(p['fileType']), style: const TextStyle(fontSize: 72))),
                    ])),
          ),
        ),
        SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(p['title'] ?? '', style: GoogleFonts.plusJakartaSans(fontSize: 22, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 8),
          Row(children: [
            Icon(Icons.person_outline, size: 16, color: AppColors.textSecondary),
            const SizedBox(width: 4),
            Text(p['creatorName'] ?? 'Creator', style: GoogleFonts.inter(color: AppColors.textSecondary)),
            const Spacer(),
            if (p['category'] != null)
              Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(color: premium.deepTeal.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
                child: Text(p['category'], style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: premium.deepTeal))),
          ]),
          const SizedBox(height: 16),

          // File info card
          PremiumCard(child: Padding(padding: const EdgeInsets.all(14), child: Row(children: [
            Text(_fileIcon(p['fileType']), style: const TextStyle(fontSize: 28)),
            const SizedBox(width: 12),
            Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('${(p['fileType'] ?? '').toString().toUpperCase()} File',
                  style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
              if (_formatSize(p['fileSizeBytes']).isNotEmpty)
                Text(_formatSize(p['fileSizeBytes']), style: GoogleFonts.inter(color: AppColors.textSecondary, fontSize: 12)),
            ]),
            const Spacer(),
            Row(children: [
              Icon(Icons.download, size: 16, color: premium.deepTeal),
              const SizedBox(width: 4),
              Text('${p['downloadCount'] ?? 0}', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: premium.deepCharcoal)),
            ]),
          ]))),
          const SizedBox(height: 16),

          // Tags
          if (p['tags'] != null && (p['tags'] as List).isNotEmpty)
            Wrap(spacing: 6, runSpacing: 6,
              children: (p['tags'] as List).map((t) => Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(color: premium.honeyGold.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(premium.tileRadius)),
                child: Text(t.toString(), style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: premium.honeyGold)),
              )).toList(),),
          if (p['tags'] != null && (p['tags'] as List).isNotEmpty) const SizedBox(height: 16),

          Text('Description', style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700, color: premium.deepCharcoal)),
          const SizedBox(height: 8),
          Text(p['description'] ?? '', style: GoogleFonts.inter(height: 1.6, color: AppColors.textSecondary)),
          const SizedBox(height: 80),
        ]))),
      ]),
      bottomNavigationBar: SafeArea(child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: Colors.white,
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 20, offset: const Offset(0, -4))]),
        child: purchased
            ? ElevatedButton.icon(
                onPressed: _downloading ? null : _download,
                icon: _downloading
                    ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.download),
                label: Text(_downloading ? 'Preparing...' : 'Download ${(p['fileType'] ?? '').toString().toUpperCase()}',
                    style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
                style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))))
            : ElevatedButton(
                onPressed: _purchasing ? null : _purchase,
                style: ElevatedButton.styleFrom(backgroundColor: premium.honeyGold, foregroundColor: premium.deepCharcoal,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius))),
                child: _purchasing
                    ? SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: premium.deepCharcoal))
                    : Text(isFree ? 'Get for Free' : 'Buy for \u20b9${p['price']}',
                        style: GoogleFonts.plusJakartaSans(fontSize: 16, fontWeight: FontWeight.w700))),
      )),
    );
  }
}
