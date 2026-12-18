import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/config/app_config.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/bookbridge_illustrations.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';

class MyListingsScreen extends ConsumerStatefulWidget {
  const MyListingsScreen({super.key});

  @override
  ConsumerState<MyListingsScreen> createState() => _MyListingsScreenState();
}

class _MyListingsScreenState extends ConsumerState<MyListingsScreen> {
  List<ListingModel> _listings = [];
  bool _loading = true;
  String? _error;
  String? _deletingId;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      final items = await authNotifier.runAuthorized((token) => api.getMyListings(token));
      if (!mounted) return;
      setState(() => _listings = items);
    } on ApiException catch (err) {
      if (err.statusCode == 401 && mounted) {
        context.push('/auth');
        return;
      }
      if (mounted) setState(() => _error = err.message);
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _confirmDelete(ListingModel listing) async {
    if (_deletingId != null) return;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Listing?'),
        content: Text(
          'Are you sure you want to remove "${listing.title}"? Buyers will no longer see it.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: const Color(0xFFB91C1C)),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    setState(() => _deletingId = listing.id);
    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      await authNotifier.runAuthorized((token) => api.deleteListing(token, listing.id));
      if (!mounted) return;
      setState(() {
        _listings = _listings.where((item) => item.id != listing.id).toList();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Listing removed successfully')),
      );
    } on ApiException catch (err) {
      if (err.statusCode == 404 && mounted) {
        setState(() {
          _listings = _listings.where((item) => item.id != listing.id).toList();
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Listing was already removed.')),
        );
        return;
      }
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.message)));
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    } finally {
      if (mounted) setState(() => _deletingId = null);
    }
  }

  Future<void> _openEdit(ListingModel listing) async {
    final changed = await context.push<bool>('/listings/${listing.id}/edit');
    if (changed == true && mounted) {
      await _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('My Book Listings'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loading ? null : _load,
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      BookBridgeNoticeBanner(message: _error!, isError: true),
                      const SizedBox(height: 12),
                      OutlinedButton(onPressed: _load, child: const Text('Retry')),
                    ],
                  ),
                )
              : _listings.isEmpty
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const BookBridgeEmptyIllustration(
                              variant: BookBridgeEmptyVariant.books,
                              size: 112,
                            ),
                            const SizedBox(height: 12),
                            const Text(
                              'No book listings yet',
                              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                            ),
                            const SizedBox(height: 6),
                            const Text(
                              'List a book for sale, donation, or exchange from the List tab.',
                              textAlign: TextAlign.center,
                              style: TextStyle(color: BookBridgeColors.inkMuted),
                            ),
                            const SizedBox(height: 16),
                            FilledButton.icon(
                              onPressed: () => context.go('/sell'),
                              icon: const Icon(Icons.add),
                              label: const Text('List a Book'),
                            ),
                          ],
                        ),
                      ),
                    )
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: _listings.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 10),
                        itemBuilder: (_, idx) {
                          final item = _listings[idx];
                          final isDeleting = _deletingId == item.id;
                          return Card(
                            clipBehavior: Clip.antiAlias,
                            child: Padding(
                              padding: const EdgeInsets.all(14),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  InkWell(
                                    onTap: () async {
                                      await context.push('/listings/${item.id}');
                                      if (mounted) _load();
                                    },
                                    child: Row(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        if (item.imageUrls.isNotEmpty) ...[
                                          ClipRRect(
                                            borderRadius: BorderRadius.circular(10),
                                            child: Image.network(
                                              AppConfig.resolveMediaUrl(item.imageUrls.first) ?? '',
                                              width: 60,
                                              height: 82,
                                              fit: BoxFit.cover,
                                              errorBuilder: (_, _, _) => Container(
                                                width: 60,
                                                height: 82,
                                                color: BookBridgeColors.forestTealLight,
                                                child: const Icon(Icons.menu_book_outlined),
                                              ),
                                            ),
                                          ),
                                          const SizedBox(width: 12),
                                        ],
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                              Row(
                                                children: [
                                                  _StatusPill(status: item.status),
                                                  const SizedBox(width: 6),
                                                  Text(
                                                    item.listingType,
                                                    style: const TextStyle(
                                                      fontSize: 11,
                                                      fontWeight: FontWeight.w600,
                                                      color: BookBridgeColors.inkMuted,
                                                    ),
                                                  ),
                                                ],
                                              ),
                                              const SizedBox(height: 6),
                                              Text(
                                                item.title,
                                                style: const TextStyle(
                                                  fontSize: 15.5,
                                                  fontWeight: FontWeight.w700,
                                                ),
                                                maxLines: 2,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                              const SizedBox(height: 2),
                                              Text(
                                                'by ${item.author} · ${item.subject}',
                                                style: const TextStyle(
                                                  fontSize: 12.5,
                                                  color: BookBridgeColors.inkMuted,
                                                ),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                              const SizedBox(height: 6),
                                              Text(
                                                item.listingType == 'SALE'
                                                    ? '₹${item.priceInr ?? 0}'
                                                    : item.listingType == 'DONATION'
                                                        ? 'Free Donation'
                                                        : 'Exchange',
                                                style: const TextStyle(
                                                  fontWeight: FontWeight.w800,
                                                  color: BookBridgeColors.forestTeal,
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const Divider(height: 20),
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.end,
                                    children: [
                                      OutlinedButton.icon(
                                        key: ValueKey('edit_listing_${item.id}'),
                                        onPressed: isDeleting ? null : () => _openEdit(item),
                                        icon: const Icon(Icons.edit_outlined, size: 16),
                                        label: const Text('Edit'),
                                      ),
                                      const SizedBox(width: 8),
                                      TextButton.icon(
                                        key: ValueKey('delete_listing_${item.id}'),
                                        style: TextButton.styleFrom(
                                          foregroundColor: const Color(0xFFB91C1C),
                                        ),
                                        onPressed: isDeleting ? null : () => _confirmDelete(item),
                                        icon: isDeleting
                                            ? const SizedBox(
                                                width: 14,
                                                height: 14,
                                                child: CircularProgressIndicator(strokeWidth: 2),
                                              )
                                            : const Icon(Icons.delete_outline, size: 16),
                                        label: Text(isDeleting ? 'Deleting...' : 'Delete'),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
    );
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = switch (status) {
      'AVAILABLE' => (const Color(0xFFD1FAE5), const Color(0xFF065F46)),
      'RESERVED' => (BookBridgeColors.terracottaLight, BookBridgeColors.terracotta),
      _ => (BookBridgeColors.paperSurface, BookBridgeColors.inkMuted),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(12)),
      child: Text(
        status,
        style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: fg),
      ),
    );
  }
}
