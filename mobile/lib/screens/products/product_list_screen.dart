import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/premium_theme.dart';
import '../../widgets/common/premium_card.dart';
import '../../core/providers/auth_provider.dart';

class ProductListScreen extends ConsumerStatefulWidget {
  const ProductListScreen({super.key});
  @override
  ConsumerState<ProductListScreen> createState() => _ProductListScreenState();
}

class _ProductListScreenState extends ConsumerState<ProductListScreen> {
  List<dynamic> _products = [];
  bool _loading = true;
  String? _category;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final api = ref.read(apiServiceProvider);
      final params = <String, dynamic>{};
      if (_category != null) params['category'] = _category;
      final res = await api.get('/products', queryParams: params);
      if (res.statusCode == 200) {
        setState(() => _products = res.data is List ? res.data : []);
      }
    } catch (_) {}
    setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final premium = Theme.of(context).extension<EduBeesPremiumTheme>()!;
    return Scaffold(
      backgroundColor: premium.softIvory,
      appBar: AppBar(
        title: Text('Digital Products', style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        backgroundColor: Colors.transparent, elevation: 0, foregroundColor: premium.deepCharcoal,
        actions: [
          PopupMenuButton<String>(
            icon: Icon(Icons.filter_list, color: premium.deepTeal),
            onSelected: (v) { _category = v == 'all' ? null : v; _load(); },
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(premium.tileRadius)),
            itemBuilder: (_) => ['all', 'template', 'ebook', 'design', 'audio', 'video', 'other']
                .map((c) => PopupMenuItem(value: c,
                  child: Row(children: [
                    Icon(_catIcon(c), size: 18, color: _category == c ? premium.deepTeal : AppColors.textSecondary),
                    const SizedBox(width: 8),
                    Text(c[0].toUpperCase() + c.substring(1),
                        style: GoogleFonts.inter(fontWeight: _category == c ? FontWeight.w600 : FontWeight.w400,
                            color: _category == c ? premium.deepTeal : premium.deepCharcoal)),
                  ]))).toList(),
          ),
        ],
      ),
      body: _loading
          ? Center(child: CircularProgressIndicator(color: premium.deepTeal))
          : _products.isEmpty
              ? Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Icon(Icons.storefront, size: 56, color: premium.deepTeal.withValues(alpha: 0.3)),
                  const SizedBox(height: 16),
                  Text('No products found', style: GoogleFonts.inter(color: AppColors.textSecondary)),
                ]))
              : RefreshIndicator(onRefresh: _load, color: premium.deepTeal,
                  child: GridView.builder(
                    padding: const EdgeInsets.all(16),
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2, childAspectRatio: 0.72,
                      crossAxisSpacing: 12, mainAxisSpacing: 12,
                    ),
                    itemCount: _products.length,
                    itemBuilder: (ctx, i) {
                      final p = _products[i];
                      return GestureDetector(
                        onTap: () => context.push('/product/${p['id']}'),
                        child: PremiumCard(child: ClipRRect(
                          borderRadius: BorderRadius.circular(premium.cardRadius),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Expanded(flex: 3,
                              child: (p['coverImage'] ?? '').toString().isNotEmpty
                                  ? Image.network(p['coverImage'], fit: BoxFit.cover, width: double.infinity)
                                  : Container(
                                      decoration: BoxDecoration(
                                        gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight,
                                          colors: [premium.deepTeal.withValues(alpha: 0.1), premium.honeyGold.withValues(alpha: 0.1)])),
                                      child: Center(child: Icon(Icons.file_present, size: 40, color: premium.deepTeal.withValues(alpha: 0.5)))),
                            ),
                            Expanded(flex: 2,
                              child: Padding(padding: const EdgeInsets.all(10), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                Text(p['title'] ?? '', maxLines: 2, overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, fontSize: 13, color: premium.deepCharcoal)),
                                const Spacer(),
                                Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                                  Text(p['price'] == 0 ? 'Free' : '\u20b9${p['price']}',
                                      style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700, color: premium.honeyGold)),
                                  Row(children: [
                                    Icon(Icons.download, size: 13, color: AppColors.textSecondary),
                                    const SizedBox(width: 2),
                                    Text('${p['downloadCount'] ?? 0}', style: GoogleFonts.inter(fontSize: 11, color: AppColors.textSecondary)),
                                  ]),
                                ]),
                              ]))),
                          ]),
                        )),
                      );
                    },
                  )),
    );
  }

  IconData _catIcon(String c) {
    switch (c) {
      case 'template': return Icons.dashboard;
      case 'ebook': return Icons.menu_book;
      case 'design': return Icons.brush;
      case 'audio': return Icons.headphones;
      case 'video': return Icons.videocam;
      default: return Icons.category;
    }
  }
}
