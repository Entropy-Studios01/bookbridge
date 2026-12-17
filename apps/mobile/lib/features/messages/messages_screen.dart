import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';

class MessagesScreen extends ConsumerWidget {
  const MessagesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authSessionProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Messages', style: TextStyle(fontWeight: FontWeight.w700))),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: auth.isAuthenticated
            ? FutureBuilder<List<dynamic>>(
                future: ref.read(apiClientProvider).getConversations(auth.accessToken!),
                builder: (context, snapshot) {
                  if (snapshot.connectionState == ConnectionState.waiting) {
                    return const Center(child: CircularProgressIndicator());
                  }
                  if (snapshot.hasError) {
                    return BookBridgeNoticeBanner(
                      message: snapshot.error.toString(),
                      isError: true,
                    );
                  }
                  final convs = snapshot.data ?? [];
                  if (convs.isEmpty) {
                    return const Center(
                      child: Text(
                        'No conversations yet. Start a chat from any book listing.',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: BookBridgeColors.inkMuted),
                      ),
                    );
                  }
                  return ListView.separated(
                    itemCount: convs.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 8),
                    itemBuilder: (_, idx) {
                      final item = convs[idx] as Map<String, dynamic>;
                      final listing = (item['listing'] as Map<String, dynamic>?) ?? {};
                      return Card(
                        child: ListTile(
                          leading: const CircleAvatar(child: Icon(Icons.chat_bubble_outline)),
                          title: Text(listing['title']?.toString() ?? 'Listing Chat'),
                          subtitle: const Text('In-app protected conversation'),
                        ),
                      );
                    },
                  );
                },
              )
            : Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.lock_outline, size: 48, color: BookBridgeColors.forestTeal),
                    const SizedBox(height: 12),
                    const Text(
                      'Sign in to view your messages',
                      style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Chat privately with buyers, sellers, and donors without sharing phone numbers.',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: BookBridgeColors.inkMuted),
                    ),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: () => context.push('/auth'),
                      child: const Text('Sign In'),
                    ),
                  ],
                ),
              ),
      ),
    );
  }
}
