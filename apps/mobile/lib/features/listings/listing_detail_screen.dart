import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/config/app_config.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/bookbridge_illustrations.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';

class ListingDetailScreen extends ConsumerStatefulWidget {
  const ListingDetailScreen({super.key, required this.listingId});

  final String listingId;

  @override
  ConsumerState<ListingDetailScreen> createState() => _ListingDetailScreenState();
}

class _ListingDetailScreenState extends ConsumerState<ListingDetailScreen> {
  ListingModel? _listing;
  bool _loading = true;
  String? _error;
  bool _submitting = false;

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
      final token = ref.read(authSessionProvider).accessToken;
      final item = await ref.read(apiClientProvider).getListing(widget.listingId, accessToken: token);
      if (mounted) setState(() => _listing = item);
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _sendRequest() async {
    final auth = ref.read(authSessionProvider);
    if (!auth.isAuthenticated) {
      context.push('/auth');
      return;
    }
    if (_listing == null) return;
    setState(() => _submitting = true);
    try {
      if (_listing!.listingType == 'EXCHANGE') {
        await ref.read(apiClientProvider).startOrGetConversation(auth.accessToken!, _listing!.id);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Conversation started! Check Messages to propose your exchange.')),
          );
          context.go('/messages');
        }
        return;
      }
      await ref.read(apiClientProvider).createRequest(
            accessToken: auth.accessToken!,
            listingId: _listing!.id,
            fulfilmentMethod: _listing!.pickupAvailable ? 'PICKUP' : 'SHIPPING',
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Request sent successfully!')),
        );
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(err.toString())),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<void> _startChat() async {
    final auth = ref.read(authSessionProvider);
    if (!auth.isAuthenticated) {
      context.push('/auth');
      return;
    }
    if (_listing == null) return;
    try {
      await ref.read(apiClientProvider).startOrGetConversation(auth.accessToken!, _listing!.id);
      if (mounted) context.go('/messages');
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    }
  }

  Future<void> _reportListing() async {
    final auth = ref.read(authSessionProvider);
    if (!auth.isAuthenticated) {
      context.push('/auth');
      return;
    }
    if (_listing == null) return;
    final reasonController = TextEditingController(text: 'Misleading condition or description');
    try {
      final submitted = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Report Listing'),
          content: TextField(
            controller: reasonController,
            decoration: const InputDecoration(labelText: 'Reason'),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Submit')),
          ],
        ),
      );
      if (submitted != true) return;
      await ref.read(apiClientProvider).submitReport(
            auth.accessToken!,
            targetType: 'LISTING',
            targetId: _listing!.id,
            reason: reasonController.text.trim(),
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Report submitted to moderators.')),
        );
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    } finally {
      reasonController.dispose();
    }
  }

  Future<void> _saveToWishlist() async {
    final auth = ref.read(authSessionProvider);
    if (!auth.isAuthenticated) {
      context.push('/auth');
      return;
    }
    if (_listing == null) return;
    try {
      await ref.read(apiClientProvider).addToWishlist(auth.accessToken!, _listing!.id);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Saved to wishlist')),
        );
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    }
  }

  Future<void> _deleteOwnedListing() async {
    final auth = ref.read(authSessionProvider);
    if (!auth.isAuthenticated || _listing == null || _submitting) return;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Listing?'),
        content: Text('Are you sure you want to remove "${_listing!.title}"?'),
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

    setState(() => _submitting = true);
    try {
      final listingId = _listing!.id;
      await ref
          .read(authSessionProvider.notifier)
          .runAuthorized((token) => ref.read(apiClientProvider).deleteListing(token, listingId));
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Listing deleted successfully')),
      );
      context.pop(true);
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authSessionProvider);
    final isOwner = auth.isAuthenticated &&
        _listing != null &&
        auth.user?.id == _listing!.ownerId;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Book Details'),
        actions: [
          if (_listing != null && isOwner) ...[
            IconButton(
              icon: const Icon(Icons.edit_outlined),
              tooltip: 'Edit listing',
              onPressed: () async {
                final updated = await context.push<bool>('/listings/${_listing!.id}/edit');
                if (updated == true && mounted) _load();
              },
            ),
            IconButton(
              icon: const Icon(Icons.delete_outline),
              tooltip: 'Delete listing',
              onPressed: _submitting ? null : _deleteOwnedListing,
            ),
          ] else if (_listing != null) ...[
            IconButton(
              icon: const Icon(Icons.bookmark_add_outlined),
              tooltip: 'Save to wishlist',
              onPressed: _saveToWishlist,
            ),
            IconButton(
              icon: const Icon(Icons.flag_outlined),
              tooltip: 'Report listing',
              onPressed: _reportListing,
            ),
          ],
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null || _listing == null
              ? Padding(
                  padding: const EdgeInsets.all(16),
                  child: BookBridgeNoticeBanner(
                    message: _error ?? 'Listing not found',
                    isError: true,
                  ),
                )
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    if (_listing!.imageUrls.isNotEmpty) ...[
                      BookBridgeFadeSlide(
                        child: SizedBox(
                          height: 196,
                          child: ListView.separated(
                            scrollDirection: Axis.horizontal,
                            itemCount: _listing!.imageUrls.length,
                            separatorBuilder: (_, _) => const SizedBox(width: 10),
                            itemBuilder: (_, idx) => ClipRRect(
                              borderRadius: BorderRadius.circular(14),
                              child: Image.network(
                                AppConfig.resolveMediaUrl(_listing!.imageUrls[idx]) ?? '',
                                width: 150,
                                height: 196,
                                fit: BoxFit.cover,
                                errorBuilder: (_, _, _) => Container(
                                  width: 150,
                                  height: 196,
                                  color: BookBridgeColors.forestTealLight,
                                  child: const Icon(Icons.menu_book_outlined, size: 36),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                    ] else ...[
                      BookBridgeFadeSlide(
                        child: Container(
                          height: 140,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [
                                BookBridgeColors.paperSurface,
                                BookBridgeColors.forestTealLight,
                              ],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: BookBridgeColors.paperBorder),
                          ),
                          child: const Center(
                            child: BookBridgeEmptyIllustration(
                              variant: BookBridgeEmptyVariant.books,
                              size: 108,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                    ],
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _listing!.title,
                              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                                    fontWeight: FontWeight.w700,
                                  ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'by ${_listing!.author}',
                              style: const TextStyle(color: BookBridgeColors.inkMuted),
                            ),
                            const SizedBox(height: 12),
                            Text(
                              _listing!.listingType == 'SALE'
                                  ? '₹${_listing!.priceInr ?? 0}${_listing!.negotiable ? ' (Negotiable)' : ''}'
                                  : _listing!.listingType == 'DONATION'
                                      ? 'Free Donation'
                                      : 'Book Exchange',
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.w800,
                                color: BookBridgeColors.forestTeal,
                              ),
                            ),
                            const Divider(height: 24),
                            Text(_listing!.description),
                            if (_listing!.wantedExchangeNotes != null &&
                                _listing!.wantedExchangeNotes!.isNotEmpty) ...[
                              const SizedBox(height: 10),
                              Text(
                                'Looking for: ${_listing!.wantedExchangeNotes}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: BookBridgeColors.forestTeal,
                                ),
                              ),
                            ],
                            const SizedBox(height: 14),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                Chip(label: Text(formatConditionLabel(_listing!.condition))),
                                Chip(label: Text(_listing!.subject)),
                                Chip(label: Text('${_listing!.city}, ${_listing!.state}')),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    if (isOwner) ...[
                      const BookBridgeNoticeBanner(
                        message: 'You own this listing. Edit details, photos, or remove it below.',
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: FilledButton.icon(
                              onPressed: () async {
                                final updated = await context.push<bool>(
                                  '/listings/${_listing!.id}/edit',
                                );
                                if (updated == true && mounted) _load();
                              },
                              icon: const Icon(Icons.edit_outlined),
                              label: const Text('Edit Listing'),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: OutlinedButton.icon(
                              style: OutlinedButton.styleFrom(
                                foregroundColor: const Color(0xFFB91C1C),
                              ),
                              onPressed: _submitting ? null : _deleteOwnedListing,
                              icon: const Icon(Icons.delete_outline),
                              label: Text(_submitting ? 'Deleting...' : 'Delete'),
                            ),
                          ),
                        ],
                      ),
                    ] else ...[
                      if (_listing!.listingType == 'SALE') ...[
                        const BookBridgeNoticeBanner(
                          message:
                              'Online payments are deferred; coordinate safe campus pickup or direct handover with the seller.',
                        ),
                        const SizedBox(height: 12),
                      ],
                      FilledButton(
                        onPressed: _submitting ? null : _sendRequest,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          child: Text(
                            _submitting
                                ? 'Sending...'
                                : _listing!.listingType == 'DONATION'
                                    ? 'Request Donated Book'
                                    : _listing!.listingType == 'EXCHANGE'
                                        ? 'Message to Propose Exchange'
                                        : 'Send Purchase Request',
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      OutlinedButton.icon(
                        onPressed: _startChat,
                        icon: const Icon(Icons.chat_bubble_outline),
                        label: const Text('Chat Privately with Owner'),
                      ),
                    ],
                  ],
                ),
    );
  }
}
