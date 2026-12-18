import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/bookbridge_illustrations.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';
import '../health/api_health_provider.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  List<ListingModel> _recent = [];
  List<ListingModel> _recommended = [];
  bool _loadingListings = true;
  String? _listingsNote;

  @override
  void initState() {
    super.initState();
    _loadRecent();
  }

  Future<void> _loadRecent() async {
    setState(() {
      _loadingListings = true;
      _listingsNote = null;
    });
    try {
      final api = ref.read(apiClientProvider);
      final token = ref.read(authSessionProvider).accessToken;
      final items = await api.discoverListings(limit: 4);
      final recs = await api.getRecommendations(accessToken: token, limit: 3).catchError((_) => <ListingModel>[]);
      if (mounted) {
        setState(() {
          _recent = items;
          _recommended = recs;
        });
      }
    } catch (err) {
      if (mounted) {
        setState(() {
          _listingsNote = err.toString().contains('500')
              ? 'API server is running; live listings will load once PostgreSQL is connected.'
              : err.toString();
        });
      }
    } finally {
      if (mounted) setState(() => _loadingListings = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final healthState = ref.watch(apiHealthProvider);
    final authState = ref.watch(authSessionProvider);

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: BookBridgeColors.forestTeal,
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(Icons.menu_book_rounded, color: Colors.white, size: 18),
            ),
            const SizedBox(width: 10),
            const Text(
              'BOOKBRIDGE',
              style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 0.4, fontSize: 18),
            ),
          ],
        ),
        actions: [
          if (!authState.isAuthenticated)
            TextButton.icon(
              onPressed: () => context.push('/auth'),
              icon: const Icon(Icons.person_outline, size: 18),
              label: const Text('Sign In'),
            )
          else
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: Chip(
                label: Text(authState.user!.name.split(' ').first),
                backgroundColor: BookBridgeColors.forestTealLight,
              ),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadRecent,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            // Editorial Hero Card
            BookBridgeFadeSlide(
              child: Container(
                padding: const EdgeInsets.fromLTRB(18, 16, 18, 18),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF0F3F3C), BookBridgeColors.forestTeal, Color(0xFF0F766E)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(18),
                  boxShadow: [
                    BoxShadow(
                      color: BookBridgeColors.forestTeal.withValues(alpha: 0.22),
                      blurRadius: 16,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const BookBridgeLibraryScene(height: 112, darkSurface: true),
                    const SizedBox(height: 10),
                    Text(
                      'Find your next book.\nGive your old books a new story.',
                      style: theme.textTheme.headlineSmall?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                        height: 1.22,
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Discover affordable textbooks, free donations, and reader-to-reader book swaps.',
                      style: TextStyle(color: Color(0xFFE6F2F0), fontSize: 13.5, height: 1.4),
                    ),
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: BookBridgeColors.forestTeal,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                        ),
                        onPressed: () => context.go('/browse'),
                        icon: const Icon(Icons.search),
                        label: const Text('Search by Title, Author, ISBN or Exam'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 20),

            // Explore Modes
            Text(
              'Explore Modes',
              style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: _ModeCard(
                    icon: Icons.shopping_bag_outlined,
                    accent: BookBridgeColors.forestTeal,
                    title: 'Buy & Sell',
                    subtitle: 'Used books',
                    onTap: () => context.go('/browse?type=SALE'),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _ModeCard(
                    icon: Icons.volunteer_activism_outlined,
                    accent: const Color(0xFF047857),
                    title: 'Donate',
                    subtitle: 'Free books',
                    onTap: () => context.go('/browse?type=DONATION'),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _ModeCard(
                    icon: Icons.swap_horiz_rounded,
                    accent: BookBridgeColors.terracotta,
                    title: 'Exchange',
                    subtitle: 'Book swap',
                    onTap: () => context.go('/browse?type=EXCHANGE'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),

            // Categories
            Text(
              'Popular Categories',
              style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                'Engineering',
                'Competitive Exams',
                'School Textbooks',
                'Medical',
                'Literature',
              ]
                  .map(
                    (cat) => ActionChip(
                      label: Text(cat),
                      backgroundColor: Colors.white,
                      side: const BorderSide(color: BookBridgeColors.paperBorder),
                      onPressed: () => context.go('/browse?q=${Uri.encodeComponent(cat)}'),
                    ),
                  )
                  .toList(),
            ),
            const SizedBox(height: 22),

            // Recently Listed Books
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Recently Listed',
                  style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                ),
                TextButton(
                  onPressed: () => context.go('/browse'),
                  child: const Text('See all'),
                ),
              ],
            ),
            if (_loadingListings)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 16),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (_recent.isNotEmpty)
              ..._recent.map(
                (item) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: ListingSummaryCard(
                    listing: item,
                    onTap: () => context.push('/listings/${item.id}'),
                  ),
                ),
              )
            else if (_listingsNote != null)
              BookBridgeNoticeBanner(message: _listingsNote!)
            else
              const BookBridgeNoticeBanner(
                message: 'No listings posted yet. Tap List in the bottom bar to publish the first book.',
              ),
            if (_recommended.isNotEmpty) ...[
              const SizedBox(height: 20),
              Text(
                'Recommended For You',
                style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 10),
              ..._recommended.map(
                (item) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: ListingSummaryCard(
                    listing: item,
                    onTap: () => context.push('/listings/${item.id}'),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 20),

            // Backend API Connectivity
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          healthState.isHealthy ? Icons.cloud_done_outlined : Icons.dns_outlined,
                          color: healthState.isHealthy ? Colors.green : BookBridgeColors.forestTeal,
                          size: 20,
                        ),
                        const SizedBox(width: 8),
                        const Expanded(
                          child: Text(
                            'Backend API Connectivity',
                            style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    if (healthState.isLoading)
                      const LinearProgressIndicator()
                    else if (healthState.isHealthy)
                      Text(
                        'Connected: API status is ${healthState.status} (${healthState.environment ?? 'dev'})',
                        style: const TextStyle(color: Colors.green, fontWeight: FontWeight.w600),
                      )
                    else if (healthState.errorMessage != null)
                      Text(
                        healthState.errorMessage!,
                        style: TextStyle(color: theme.colorScheme.error, fontSize: 12.5),
                      )
                    else
                      const Text(
                        'Verify live connection from this Android phone to the NestJS API.',
                        style: TextStyle(fontSize: 12.5, color: BookBridgeColors.inkMuted),
                      ),
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      onPressed: healthState.isLoading
                          ? null
                          : () => ref.read(apiHealthProvider.notifier).checkHealth(),
                      icon: const Icon(Icons.refresh, size: 18),
                      label: const Text('Check API Health'),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ModeCard extends StatelessWidget {
  const _ModeCard({
    required this.icon,
    required this.accent,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final Color accent;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, color: accent, size: 22),
              const SizedBox(height: 8),
              Text(
                title,
                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: const TextStyle(fontSize: 11.5, color: BookBridgeColors.inkMuted),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
