import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../health/api_health_provider.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final healthState = ref.watch(apiHealthProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'BOOKBRIDGE',
          style: TextStyle(fontWeight: FontWeight.w700, letterSpacing: 0.6),
        ),
        actions: [
          TextButton.icon(
            onPressed: () => context.push('/auth'),
            icon: const Icon(Icons.person_outline),
            label: const Text('Sign In'),
          ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                gradient: LinearGradient(
                  colors: [
                    theme.colorScheme.primary,
                    theme.colorScheme.primaryContainer,
                  ],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Find your next book.\nGive your old books a new story.',
                    style: theme.textTheme.headlineSmall?.copyWith(
                      color: theme.colorScheme.onPrimary,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Buy, sell, donate, or exchange academic and everyday books across your community.',
                    style: theme.textTheme.bodyMedium?.copyWith(
                      color: theme.colorScheme.onPrimary.withValues(alpha: 0.9),
                    ),
                  ),
                  const SizedBox(height: 16),
                  FilledButton.tonalIcon(
                    onPressed: () => context.push('/browse'),
                    icon: const Icon(Icons.search),
                    label: const Text('Browse & Search Books'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            Text(
              'Explore Modes',
              style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _ModeCard(
                    icon: Icons.shopping_bag_outlined,
                    title: 'Buy & Sell',
                    subtitle: 'Affordable used books',
                    onTap: () => context.push('/browse?type=SALE'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _ModeCard(
                    icon: Icons.volunteer_activism_outlined,
                    title: 'Donate',
                    subtitle: 'Free books for learners',
                    onTap: () => context.push('/browse?type=DONATION'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _ModeCard(
                    icon: Icons.swap_horiz_rounded,
                    title: 'Exchange',
                    subtitle: 'Swap with readers',
                    onTap: () => context.push('/browse?type=EXCHANGE'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            Text(
              'Popular Categories',
              style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: const [
                Chip(label: Text('Engineering')),
                Chip(label: Text('Competitive Exams')),
                Chip(label: Text('School Textbooks')),
                Chip(label: Text('Literature')),
                Chip(label: Text('Hindi & Regional')),
              ],
            ),
            const SizedBox(height: 24),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          healthState.isHealthy ? Icons.cloud_done_outlined : Icons.dns_outlined,
                          color: healthState.isHealthy ? Colors.green : theme.colorScheme.primary,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Backend API Connectivity',
                            style: theme.textTheme.titleSmall?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    if (healthState.isLoading)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 8),
                        child: LinearProgressIndicator(),
                      )
                    else if (healthState.isHealthy)
                      Text(
                        'Connected: API status is ${healthState.status} (${healthState.environment ?? 'dev'})',
                        style: const TextStyle(color: Colors.green, fontWeight: FontWeight.w600),
                      )
                    else if (healthState.errorMessage != null)
                      Text(
                        healthState.errorMessage!,
                        style: TextStyle(color: theme.colorScheme.error),
                      )
                    else
                      const Text(
                        'Tap below to test live connectivity from this Android emulator to the NestJS API.',
                      ),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: healthState.isLoading
                          ? null
                          : () => ref.read(apiHealthProvider.notifier).checkHealth(),
                      icon: const Icon(Icons.refresh),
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
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, color: theme.colorScheme.primary),
              const SizedBox(height: 8),
              Text(
                title,
                style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 4),
              Text(
                subtitle,
                style: theme.textTheme.bodySmall,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
