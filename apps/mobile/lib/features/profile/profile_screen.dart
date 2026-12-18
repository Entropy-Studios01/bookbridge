import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/config/app_config.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/bookbridge_illustrations.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  Map<String, dynamic>? _dashboard;
  List<dynamic> _requests = [];
  List<ListingModel> _myListings = [];
  List<ListingModel> _recent = [];
  List<dynamic> _wishlist = [];
  List<dynamic> _notifications = [];
  List<dynamic> _verifications = [];
  List<dynamic> _colleges = [];
  bool _loading = false;
  String? _loadedToken;

  @override
  void initState() {
    super.initState();
    _loadColleges();
  }

  Future<void> _loadColleges() async {
    try {
      final rows = await ref.read(apiClientProvider).getColleges();
      if (mounted) setState(() => _colleges = rows);
    } catch (_) {
      // Optional campus directory preview; ignore offline errors cleanly.
    }
  }

  Future<void> _loadMemberData(String token) async {
    if (_loading) return;
    setState(() => _loading = true);
    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      final results = await authNotifier.runAuthorized(
        (freshToken) => Future.wait([
          api.getMyDashboard(freshToken),
          api.getMyRequests(freshToken),
          api.getMyListings(freshToken),
          api.getRecentlyViewed(freshToken),
          api.getWishlist(freshToken),
          api.getNotifications(freshToken),
          api.getMyStudentVerifications(freshToken),
        ]),
      );
      if (mounted) {
        final activeToken = ref.read(authSessionProvider).accessToken ?? token;
        setState(() {
          _dashboard = results[0] as Map<String, dynamic>;
          _requests = results[1] as List<dynamic>;
          _myListings = results[2] as List<ListingModel>;
          _recent = results[3] as List<ListingModel>;
          _wishlist = results[4] as List<dynamic>;
          _notifications = results[5] as List<dynamic>;
          _verifications = results[6] as List<dynamic>;
          _loadedToken = activeToken;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loadedToken = token);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _updateOrderStatus(String token, String orderId, String status) async {
    try {
      await ref.read(authSessionProvider.notifier).runAuthorized(
            (freshToken) => ref.read(apiClientProvider).updateOrderStatus(freshToken, orderId, status),
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Request updated to $status')),
        );
      }
      await _loadMemberData(ref.read(authSessionProvider).accessToken ?? token);
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    }
  }

  Future<void> _removeWishlist(String token, String listingId) async {
    try {
      await ref.read(authSessionProvider.notifier).runAuthorized(
            (freshToken) => ref.read(apiClientProvider).removeFromWishlist(freshToken, listingId),
          );
      await _loadMemberData(ref.read(authSessionProvider).accessToken ?? token);
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    }
  }

  Future<void> _markNotificationRead(String token, String notificationId) async {
    try {
      await ref.read(authSessionProvider.notifier).runAuthorized(
            (freshToken) =>
                ref.read(apiClientProvider).markNotificationRead(freshToken, notificationId),
          );
      await _loadMemberData(ref.read(authSessionProvider).accessToken ?? token);
    } catch (_) {
      // Non-critical UI refresh error.
    }
  }

  Future<void> _markAllNotificationsRead(String token) async {
    try {
      await ref.read(authSessionProvider.notifier).runAuthorized(
            (freshToken) => ref.read(apiClientProvider).markAllNotificationsRead(freshToken),
          );
      await _loadMemberData(ref.read(authSessionProvider).accessToken ?? token);
    } catch (_) {
      // Non-critical UI refresh error.
    }
  }

  Future<void> _submitOrderReview(String token, String orderId) async {
    int rating = 5;
    final commentCtrl = TextEditingController();
    try {
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => StatefulBuilder(
          builder: (ctx, setDialogState) => AlertDialog(
            title: const Text('Leave Review'),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<int>(
                  initialValue: rating,
                  decoration: const InputDecoration(labelText: 'Rating'),
                  items: [5, 4, 3, 2, 1]
                      .map((n) => DropdownMenuItem(value: n, child: Text('$n Stars')))
                      .toList(),
                  onChanged: (val) => setDialogState(() => rating = val ?? 5),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: commentCtrl,
                  decoration: const InputDecoration(labelText: 'Comment (optional)'),
                ),
              ],
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
              FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Publish')),
            ],
          ),
        ),
      );
      if (ok != true) return;
      await ref.read(apiClientProvider).submitReview(
            token,
            orderRequestId: orderId,
            rating: rating,
            comment: commentCtrl.text,
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Review published!')),
        );
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    } finally {
      commentCtrl.dispose();
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authSessionProvider);
    if (auth.isAuthenticated && auth.accessToken != null && _loadedToken != auth.accessToken) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && auth.accessToken != null) {
          _loadMemberData(auth.accessToken!);
        }
      });
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile', style: TextStyle(fontWeight: FontWeight.w700)),
        actions: [
          if (auth.isAuthenticated && auth.accessToken != null)
            IconButton(
              icon: const Icon(Icons.refresh),
              onPressed: () => _loadMemberData(auth.accessToken!),
            ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (!auth.isAuthenticated) ...[
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [BookBridgeColors.paperSurface, BookBridgeColors.forestTealLight],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const BookBridgeLibraryScene(height: 118),
                    ),
                    const SizedBox(height: 14),
                    const Text(
                      'Join BOOKBRIDGE',
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Sign in or create an account to list books, request donations, and message readers.',
                      style: TextStyle(color: BookBridgeColors.inkMuted),
                    ),
                    const SizedBox(height: 14),
                    FilledButton(
                      onPressed: () => context.push('/auth'),
                      child: const Text('Sign In / Register'),
                    ),
                  ],
                ),
              ),
            ),
            if (_colleges.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text(
                'Supported Campuses',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              ..._colleges.take(4).map((row) {
                final c = row as Map<String, dynamic>;
                return Card(
                  child: ListTile(
                    leading: const Icon(Icons.school_outlined, color: BookBridgeColors.forestTeal),
                    title: Text(c['name']?.toString() ?? 'Campus'),
                    subtitle: Text('${c['city'] ?? ''}, ${c['state'] ?? ''}'),
                  ),
                );
              }),
            ],
          ] else ...[
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: CircleAvatar(
                        radius: 26,
                        backgroundColor: BookBridgeColors.forestTealLight,
                        backgroundImage: AppConfig.resolveMediaUrl(auth.user!.avatarUrl) != null
                            ? NetworkImage(AppConfig.resolveMediaUrl(auth.user!.avatarUrl)!)
                            : null,
                        child: AppConfig.resolveMediaUrl(auth.user!.avatarUrl) == null
                            ? const Icon(Icons.person, color: BookBridgeColors.forestTeal)
                            : null,
                      ),
                      title: Text(
                        auth.user!.name,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(auth.user!.email),
                          if ((auth.user!.city ?? '').isNotEmpty ||
                              (auth.user!.state ?? '').isNotEmpty)
                            Text(
                              [auth.user!.city, auth.user!.state]
                                  .where((s) => s != null && s.trim().isNotEmpty)
                                  .join(', '),
                              style: const TextStyle(
                                fontSize: 12,
                                color: BookBridgeColors.inkMuted,
                              ),
                            ),
                        ],
                      ),
                      trailing: OutlinedButton.icon(
                        key: const ValueKey('edit_profile_button'),
                        onPressed: () async {
                          final changed = await context.push<bool>('/profile/edit');
                          if (changed == true && mounted && auth.accessToken != null) {
                            await _loadMemberData(auth.accessToken!);
                          }
                        },
                        icon: const Icon(Icons.edit_outlined, size: 16),
                        label: const Text('Edit'),
                      ),
                    ),
                    if ((auth.user!.bio ?? '').isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        auth.user!.bio!,
                        style: const TextStyle(fontSize: 13, color: BookBridgeColors.inkPrimary),
                      ),
                    ],
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: auth.user!.roles
                          .map(
                            (r) => Chip(
                              label: Text(r, style: const TextStyle(fontSize: 11)),
                              visualDensity: VisualDensity.compact,
                            ),
                          )
                          .toList(),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            if (_loading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 16),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (_dashboard != null) ...[
              const Text(
                'Marketplace Summary',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 8,
                crossAxisSpacing: 8,
                childAspectRatio: 2.2,
                children: [
                  _MetricCard(
                    label: 'Active Listings',
                    value: '${_dashboard!['myActiveListings'] ?? 0}',
                  ),
                  _MetricCard(
                    label: 'Listing Views',
                    value: '${_dashboard!['totalListingViews'] ?? 0}',
                  ),
                  _MetricCard(
                    label: 'Active Requests',
                    value: '${_dashboard!['outgoingOrdersActive'] ?? 0}',
                  ),
                  _MetricCard(
                    label: 'Saved Books',
                    value: '${_dashboard!['wishlistCount'] ?? 0}',
                  ),
                ],
              ),
            ],
            if (_requests.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text(
                'My Recent Requests',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              ..._requests.take(5).map((raw) {
                final order = raw as Map<String, dynamic>;
                final listing = (order['listing'] as Map<String, dynamic>?) ?? {};
                final status = order['status']?.toString() ?? 'REQUESTED';
                final orderId = order['id']?.toString() ?? '';
                return Card(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Column(
                      children: [
                        ListTile(
                          title: Text(listing['title']?.toString() ?? 'Order'),
                          subtitle: Text('Status: $status'),
                          trailing: Text(
                            (order['totalAmountInr'] ?? order['agreedPriceInr']) != null
                                ? '₹${order['totalAmountInr'] ?? order['agreedPriceInr']}'
                                : 'Free',
                            style: const TextStyle(fontWeight: FontWeight.w700),
                          ),
                        ),
                        if (status == 'REQUESTED' || status == 'ACCEPTED')
                          Padding(
                            padding: const EdgeInsets.only(right: 12, bottom: 6),
                            child: Align(
                              alignment: Alignment.centerRight,
                              child: TextButton(
                                onPressed: () =>
                                    _updateOrderStatus(auth.accessToken!, orderId, 'CANCELLED'),
                                child: const Text('Cancel Request'),
                              ),
                            ),
                          )
                        else if (status == 'READY_FOR_PICKUP' || status == 'SHIPPED')
                          Padding(
                            padding: const EdgeInsets.only(right: 12, bottom: 6),
                            child: Align(
                              alignment: Alignment.centerRight,
                              child: FilledButton.tonal(
                                onPressed: () =>
                                    _updateOrderStatus(auth.accessToken!, orderId, 'COMPLETED'),
                                child: const Text('Confirm Received'),
                              ),
                            ),
                          )
                        else if (status == 'COMPLETED')
                          Padding(
                            padding: const EdgeInsets.only(right: 12, bottom: 6),
                            child: Align(
                              alignment: Alignment.centerRight,
                              child: OutlinedButton(
                                onPressed: () => _submitOrderReview(auth.accessToken!, orderId),
                                child: const Text('Leave Review'),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                );
              }),
            ],
            if (_wishlist.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text(
                'Saved Wishlist',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              ..._wishlist.take(5).map((raw) {
                final item = raw as Map<String, dynamic>;
                final listing = (item['listing'] as Map<String, dynamic>?) ?? {};
                final listingId = listing['id']?.toString() ?? '';
                return Card(
                  child: ListTile(
                    title: Text(listing['title']?.toString() ?? 'Saved Book'),
                    subtitle: Text(listing['author']?.toString() ?? ''),
                    onTap: listingId.isNotEmpty ? () => context.push('/listings/$listingId') : null,
                    trailing: IconButton(
                      icon: const Icon(Icons.bookmark_remove_outlined),
                      onPressed: () => _removeWishlist(auth.accessToken!, listingId),
                    ),
                  ),
                );
              }),
            ],
            if (_notifications.isNotEmpty) ...[
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Notifications',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                  ),
                  TextButton(
                    onPressed: () => _markAllNotificationsRead(auth.accessToken!),
                    child: const Text('Mark all read'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              ..._notifications.take(4).map((raw) {
                final notif = raw as Map<String, dynamic>;
                final isUnread = notif['readAt'] == null;
                final notifId = notif['id']?.toString() ?? '';
                return Card(
                  child: ListTile(
                    leading: Icon(
                      isUnread ? Icons.notifications_active : Icons.notifications_none,
                      color: isUnread ? BookBridgeColors.forestTeal : BookBridgeColors.inkMuted,
                    ),
                    title: Text(notif['type']?.toString() ?? 'Update'),
                    subtitle: Text(isUnread ? 'Unread' : 'Read'),
                    trailing: isUnread
                        ? TextButton(
                            onPressed: () => _markNotificationRead(auth.accessToken!, notifId),
                            child: const Text('Mark read'),
                          )
                        : null,
                  ),
                );
              }),
            ],
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'My Book Listings',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                ),
                TextButton(
                  key: const ValueKey('manage_my_listings_button'),
                  onPressed: () async {
                    await context.push('/my-listings');
                    if (mounted && auth.accessToken != null) {
                      await _loadMemberData(auth.accessToken!);
                    }
                  },
                  child: Text('Manage (${_myListings.length})'),
                ),
              ],
            ),
            const SizedBox(height: 6),
            if (_myListings.isEmpty)
              Card(
                child: ListTile(
                  leading: const Icon(Icons.menu_book_outlined, color: BookBridgeColors.forestTeal),
                  title: const Text('No listings published yet'),
                  subtitle: const Text('Sell, donate, or exchange a book with your campus.'),
                  trailing: TextButton(
                    onPressed: () => context.go('/sell'),
                    child: const Text('List'),
                  ),
                ),
              )
            else
              ..._myListings.take(3).map(
                    (item) => Card(
                      child: ListTile(
                        title: Text(item.title, maxLines: 1, overflow: TextOverflow.ellipsis),
                        subtitle: Text(
                          '${item.status} · ${item.listingType == 'SALE' ? '₹${item.priceInr ?? 0}' : item.listingType}',
                        ),
                        onTap: () async {
                          await context.push('/listings/${item.id}');
                          if (mounted && auth.accessToken != null) {
                            await _loadMemberData(auth.accessToken!);
                          }
                        },
                        trailing: IconButton(
                          icon: const Icon(Icons.edit_outlined),
                          tooltip: 'Edit listing',
                          onPressed: () async {
                            final changed = await context.push<bool>('/listings/${item.id}/edit');
                            if (changed == true && mounted && auth.accessToken != null) {
                              await _loadMemberData(auth.accessToken!);
                            }
                          },
                        ),
                      ),
                    ),
                  ),
            const SizedBox(height: 16),
            const Text(
              'Student & Campus Verification',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Campus Trust Status',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                        Chip(
                          label: Text(
                            _verifications.isEmpty
                                ? 'NOT SUBMITTED'
                                : ((_verifications.first as Map<String, dynamic>)['status']
                                        ?.toString() ??
                                    'PENDING'),
                            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
                          ),
                          visualDensity: VisualDensity.compact,
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      _verifications.isEmpty
                          ? 'Upload your student ID card photo, college email, or enrollment number.'
                          : ((_verifications.first as Map<String, dynamic>)['reviewNote']
                                      ?.toString() ??
                                  'View your submitted verification status and uploaded ID card.'),
                      style: const TextStyle(fontSize: 12.5, color: BookBridgeColors.inkMuted),
                    ),
                    const SizedBox(height: 12),
                    FilledButton.icon(
                      key: const ValueKey('open_verification_button'),
                      onPressed: () async {
                        await context.push('/profile/verification');
                        if (mounted && auth.accessToken != null) {
                          await _loadMemberData(auth.accessToken!);
                        }
                      },
                      icon: const Icon(Icons.badge_outlined, size: 18),
                      label: Text(
                        _verifications.isEmpty
                            ? 'Upload Student ID & Verify'
                            : 'View Status / Upload ID',
                      ),
                    ),
                  ],
                ),
              ),
            ),
            if (_recent.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text(
                'Recently Viewed',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              ..._recent.take(4).map(
                    (item) => Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: ListingSummaryCard(
                        listing: item,
                        onTap: () => context.push('/listings/${item.id}'),
                      ),
                    ),
                  ),
            ],
            const SizedBox(height: 16),
            OutlinedButton.icon(
              onPressed: () {
                _loadedToken = null;
                _dashboard = null;
                _requests = [];
                _myListings = [];
                _recent = [];
                _wishlist = [];
                _notifications = [];
                _verifications = [];
                ref.read(authSessionProvider.notifier).logout();
              },
              icon: const Icon(Icons.logout),
              label: const Text('Sign Out'),
            ),
          ],
        ],
      ),
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              value,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: BookBridgeColors.forestTeal,
              ),
            ),
            Text(
              label,
              style: const TextStyle(fontSize: 12, color: BookBridgeColors.inkMuted),
            ),
          ],
        ),
      ),
    );
  }
}
