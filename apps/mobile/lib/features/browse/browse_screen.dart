import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';

class BrowseScreen extends ConsumerStatefulWidget {
  const BrowseScreen({super.key, this.initialType, this.initialQuery});

  final String? initialType;
  final String? initialQuery;

  @override
  ConsumerState<BrowseScreen> createState() => _BrowseScreenState();
}

class _BrowseScreenState extends ConsumerState<BrowseScreen> {
  final TextEditingController _searchController = TextEditingController();
  late String _selectedType;
  String _sort = 'newest';
  List<ListingModel> _items = [];
  bool _loading = true;
  String? _notice;

  @override
  void initState() {
    super.initState();
    _selectedType = widget.initialType ?? 'ALL';
    if (widget.initialQuery != null) {
      _searchController.text = widget.initialQuery!;
    }
    _fetchListings();
  }

  @override
  void didUpdateWidget(covariant BrowseScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialType != oldWidget.initialType && widget.initialType != null) {
      _selectedType = widget.initialType!;
      _fetchListings();
    }
    if (widget.initialQuery != oldWidget.initialQuery && widget.initialQuery != null) {
      _searchController.text = widget.initialQuery!;
      _fetchListings();
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _fetchListings() async {
    setState(() {
      _loading = true;
      _notice = null;
    });
    try {
      final rows = await ref.read(apiClientProvider).discoverListings(
            q: _searchController.text,
            listingType: _selectedType,
            sort: _sort,
          );
      if (mounted) setState(() => _items = rows);
    } catch (err) {
      if (mounted) {
        setState(() {
          _notice = err.toString().contains('500')
              ? 'API server is live; listings require Supabase PostgreSQL credentials to query.'
              : err.toString();
        });
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Discover Books', style: TextStyle(fontWeight: FontWeight.w700)),
        actions: [
          PopupMenuButton<String>(
            icon: const Icon(Icons.sort),
            initialValue: _sort,
            onSelected: (value) {
              setState(() => _sort = value);
              _fetchListings();
            },
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'newest', child: Text('Newest')),
              PopupMenuItem(value: 'price_asc', child: Text('Price: Low to High')),
              PopupMenuItem(value: 'price_desc', child: Text('Price: High to Low')),
            ],
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
        child: Column(
          children: [
            TextField(
              controller: _searchController,
              textInputAction: TextInputAction.search,
              onSubmitted: (_) => _fetchListings(),
              decoration: InputDecoration(
                hintText: 'Search title, author, ISBN, exam...',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: IconButton(
                  icon: const Icon(Icons.arrow_forward),
                  onPressed: _fetchListings,
                ),
              ),
            ),
            const SizedBox(height: 10),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: ['ALL', 'SALE', 'DONATION', 'EXCHANGE'].map((type) {
                  final label = type == 'ALL'
                      ? 'All'
                      : type == 'SALE'
                          ? 'Buy'
                          : type == 'DONATION'
                              ? 'Donate'
                              : 'Exchange';
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(label),
                      selected: _selectedType == type,
                      onSelected: (_) {
                        setState(() => _selectedType = type);
                        _fetchListings();
                      },
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 12),
            if (_notice != null) ...[
              BookBridgeNoticeBanner(message: _notice!),
              const SizedBox(height: 12),
            ],
            Expanded(
              child: _loading
                  ? const Center(child: CircularProgressIndicator())
                  : _items.isNotEmpty
                      ? RefreshIndicator(
                          onRefresh: _fetchListings,
                          child: ListView.separated(
                            itemCount: _items.length,
                            separatorBuilder: (_, _) => const SizedBox(height: 10),
                            itemBuilder: (_, idx) => ListingSummaryCard(
                              listing: _items[idx],
                              onTap: () => context.push('/listings/${_items[idx].id}'),
                            ),
                          ),
                        )
                      : Center(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.menu_book_outlined,
                                size: 48,
                                color: BookBridgeColors.forestTeal,
                              ),
                              const SizedBox(height: 10),
                              Text(
                                'No books matching $_selectedType',
                                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
                              ),
                              const SizedBox(height: 4),
                              const Text(
                                'Pull down to refresh or adjust your filters.',
                                style: TextStyle(color: BookBridgeColors.inkMuted, fontSize: 13),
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
