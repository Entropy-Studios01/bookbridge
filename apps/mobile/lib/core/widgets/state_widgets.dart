import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../network/api_client.dart';
import '../theme/app_theme.dart';
import 'bookbridge_illustrations.dart';

String formatConditionLabel(String condition) {
  switch (condition) {
    case 'LIKE_NEW':
      return 'Like New';
    case 'VERY_GOOD':
      return 'Very Good';
    case 'GOOD':
      return 'Good';
    case 'ACCEPTABLE':
      return 'Acceptable';
    default:
      return condition;
  }
}

class ListingSummaryCard extends StatelessWidget {
  const ListingSummaryCard({
    super.key,
    required this.listing,
    required this.onTap,
  });

  final ListingModel listing;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isDonation = listing.listingType == 'DONATION';
    final isExchange = listing.listingType == 'EXCHANGE';

    final badgeColor = isDonation
        ? const Color(0xFFD1FAE5)
        : isExchange
            ? BookBridgeColors.terracottaLight
            : BookBridgeColors.forestTealLight;
    final badgeTextColor = isDonation
        ? const Color(0xFF065F46)
        : isExchange
            ? BookBridgeColors.terracotta
            : BookBridgeColors.forestTeal;

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (listing.imageUrls.isNotEmpty) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.network(
                    AppConfig.resolveMediaUrl(listing.imageUrls.first) ?? '',
                    width: 72,
                    height: 96,
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) => Container(
                      width: 72,
                      height: 96,
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [BookBridgeColors.forestTealLight, BookBridgeColors.terracottaLight],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                      ),
                      child: const Icon(Icons.menu_book_outlined, color: BookBridgeColors.forestTeal),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
              ] else ...[
                Container(
                  width: 6,
                  height: 92,
                  decoration: BoxDecoration(
                    color: badgeTextColor.withValues(alpha: 0.72),
                    borderRadius: BorderRadius.circular(4),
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
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: badgeColor,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            isDonation
                                ? 'Free Donation'
                                : isExchange
                                    ? 'Exchange'
                                    : 'For Sale',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: badgeTextColor,
                            ),
                          ),
                        ),
                        const Spacer(),
                        Text(
                          formatConditionLabel(listing.condition),
                          style: const TextStyle(
                            fontSize: 11,
                            color: BookBridgeColors.inkMuted,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(
                      listing.title,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                            color: BookBridgeColors.inkPrimary,
                          ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'by ${listing.author} · ${listing.subject}',
                      style: const TextStyle(fontSize: 12, color: BookBridgeColors.inkMuted),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Text(
                          listing.listingType == 'SALE'
                              ? '₹${listing.priceInr ?? 0}'
                              : isDonation
                                  ? 'Free'
                                  : 'Swap',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: isDonation ? const Color(0xFF047857) : BookBridgeColors.inkPrimary,
                          ),
                        ),
                        const Spacer(),
                        const Icon(Icons.location_on_outlined, size: 14, color: BookBridgeColors.inkMuted),
                        const SizedBox(width: 3),
                        Flexible(
                          child: Text(
                            '${listing.city}, ${listing.state}',
                            style: const TextStyle(fontSize: 12, color: BookBridgeColors.inkMuted),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class BookBridgeNoticeBanner extends StatelessWidget {
  const BookBridgeNoticeBanner({
    super.key,
    required this.message,
    this.isError = false,
  });

  final String message;
  final bool isError;

  @override
  Widget build(BuildContext context) {
    return BookBridgeFadeSlide(
      offsetY: 6,
      duration: const Duration(milliseconds: 220),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: isError ? const Color(0xFFFEF2F2) : BookBridgeColors.terracottaLight,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isError ? const Color(0xFFFECACA) : const Color(0xFFFDE68A),
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(
              isError ? Icons.error_outline : Icons.info_outline,
              size: 18,
              color: isError ? const Color(0xFFB91C1C) : BookBridgeColors.terracotta,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                message,
                style: TextStyle(
                  fontSize: 12.5,
                  color: isError ? const Color(0xFF7F1D1D) : BookBridgeColors.inkPrimary,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
