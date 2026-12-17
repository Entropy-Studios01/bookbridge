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
                      final owner = (item['owner'] as Map<String, dynamic>?) ?? {};
                      final buyer = (item['buyerOrRequester'] as Map<String, dynamic>?) ?? {};
                      final otherName = item['ownerId'] == auth.user?.id
                          ? (buyer['name']?.toString() ?? 'Buyer')
                          : (owner['name']?.toString() ?? 'Seller');
                      final convId = item['id']?.toString() ?? '';
                      return Card(
                        child: ListTile(
                          leading: const CircleAvatar(child: Icon(Icons.chat_bubble_outline)),
                          title: Text(listing['title']?.toString() ?? 'Listing Chat'),
                          subtitle: Text('With $otherName · Tap to open conversation'),
                          trailing: const Icon(Icons.chevron_right),
                          onTap: () => showModalBottomSheet<void>(
                            context: context,
                            isScrollControlled: true,
                            builder: (_) => _ChatSheet(
                              conversationId: convId,
                              title: listing['title']?.toString() ?? 'Conversation',
                              accessToken: auth.accessToken!,
                            ),
                          ),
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

class _ChatSheet extends ConsumerStatefulWidget {
  const _ChatSheet({
    required this.conversationId,
    required this.title,
    required this.accessToken,
  });

  final String conversationId;
  final String title;
  final String accessToken;

  @override
  ConsumerState<_ChatSheet> createState() => _ChatSheetState();
}

class _ChatSheetState extends ConsumerState<_ChatSheet> {
  final TextEditingController _controller = TextEditingController();
  List<dynamic> _messages = [];
  bool _loading = true;
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final api = ref.read(apiClientProvider);
      final rows = await api.getConversationMessages(widget.accessToken, widget.conversationId);
      await api.markConversationRead(widget.accessToken, widget.conversationId).catchError((_) {});
      if (mounted) setState(() => _messages = rows);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _send() async {
    final text = _controller.text.trim();
    if (text.isEmpty || _sending) return;
    setState(() => _sending = true);
    try {
      await ref
          .read(apiClientProvider)
          .sendChatMessage(widget.accessToken, widget.conversationId, text);
      _controller.clear();
      await _load();
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + bottomInset),
      child: SizedBox(
        height: 420,
        child: Column(
          children: [
            Text(widget.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            const Divider(),
            Expanded(
              child: _loading
                  ? const Center(child: CircularProgressIndicator())
                  : _messages.isEmpty
                      ? const Center(child: Text('No messages yet. Say hello!'))
                      : ListView.builder(
                          itemCount: _messages.length,
                          itemBuilder: (_, idx) {
                            final msg = _messages[idx] as Map<String, dynamic>;
                            final text = msg['messageText']?.toString() ?? msg['body']?.toString() ?? '';
                            return ListTile(
                              dense: true,
                              title: Text(text),
                              subtitle: Text(
                                ((msg['sender'] as Map<String, dynamic>?)?['name'] ?? 'Member')
                                    .toString(),
                              ),
                            );
                          },
                        ),
            ),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _controller,
                    decoration: const InputDecoration(hintText: 'Write a message...'),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: _sending ? null : _send,
                  child: const Text('Send'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
