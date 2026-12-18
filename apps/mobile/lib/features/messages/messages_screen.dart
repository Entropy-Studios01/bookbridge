import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/bookbridge_illustrations.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';
import 'chat_socket_service.dart';

final chatSocketServiceProvider = Provider<ChatSocketService>((ref) {
  final service = ChatSocketService();
  ref.onDispose(service.dispose);
  return service;
});

class MessagesScreen extends ConsumerStatefulWidget {
  const MessagesScreen({super.key});

  @override
  ConsumerState<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends ConsumerState<MessagesScreen> {
  List<dynamic> _conversations = [];
  bool _loading = false;
  String? _error;
  String? _loadedToken;

  Future<void> _loadConversations(String token) async {
    if (_loading) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final rows = await ref.read(apiClientProvider).getConversations(token);
      if (mounted) {
        setState(() {
          _conversations = rows;
          _loadedToken = token;
        });
      }
    } catch (err) {
      if (mounted) {
        setState(() {
          _error = err.toString();
          _loadedToken = token;
        });
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authSessionProvider);
    final socketService = ref.read(chatSocketServiceProvider);

    if (auth.isAuthenticated && auth.accessToken != null) {
      if (_loadedToken != auth.accessToken) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted || auth.accessToken == null) return;
          socketService.ensureConnected(auth.accessToken!);
          _loadConversations(auth.accessToken!);
        });
      }
    } else if (_loadedToken != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        socketService.disconnect();
        setState(() {
          _loadedToken = null;
          _conversations = [];
          _error = null;
        });
      });
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Messages', style: TextStyle(fontWeight: FontWeight.w700)),
        actions: [
          if (auth.isAuthenticated && auth.accessToken != null) ...[
            IconButton(
              icon: const Icon(Icons.refresh),
              tooltip: 'Refresh conversations',
              onPressed: _loading ? null : () => _loadConversations(auth.accessToken!),
            ),
            StreamBuilder<ChatSocketStatus>(
              stream: socketService.statusStream,
              initialData: socketService.status,
              builder: (_, snap) {
                final status = snap.data ?? ChatSocketStatus.disconnected;
                final label = status == ChatSocketStatus.connected
                    ? 'Live'
                    : status == ChatSocketStatus.reconnecting || status == ChatSocketStatus.connecting
                        ? 'Syncing'
                        : 'REST';
                final color = status == ChatSocketStatus.connected
                    ? const Color(0xFF047857)
                    : BookBridgeColors.inkMuted;
                return Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: Chip(
                    label: Text(label, style: TextStyle(fontSize: 11, color: color)),
                    visualDensity: VisualDensity.compact,
                  ),
                );
              },
            ),
          ],
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: auth.isAuthenticated
            ? _loading && _conversations.isEmpty
                ? const Center(child: CircularProgressIndicator())
                : _error != null && _conversations.isEmpty
                    ? BookBridgeNoticeBanner(message: _error!, isError: true)
                    : _conversations.isEmpty
                        ? RefreshIndicator(
                            onRefresh: () => _loadConversations(auth.accessToken!),
                            child: ListView(
                              children: const [
                                SizedBox(height: 44),
                                Center(
                                  child: BookBridgeEmptyIllustration(
                                    variant: BookBridgeEmptyVariant.chat,
                                    size: 112,
                                  ),
                                ),
                                SizedBox(height: 12),
                                Center(
                                  child: Text(
                                    'No conversations yet. Start a chat from any book listing.',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(color: BookBridgeColors.inkMuted),
                                  ),
                                ),
                              ],
                            ),
                          )
                        : RefreshIndicator(
                            onRefresh: () => _loadConversations(auth.accessToken!),
                            child: ListView.separated(
                              itemCount: _conversations.length,
                              separatorBuilder: (_, _) => const SizedBox(height: 8),
                              itemBuilder: (_, idx) {
                                final item = _conversations[idx] as Map<String, dynamic>;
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
                                    onTap: () async {
                                      await showModalBottomSheet<void>(
                                        context: context,
                                        isScrollControlled: true,
                                        builder: (_) => _ChatSheet(
                                          conversationId: convId,
                                          title: listing['title']?.toString() ?? 'Conversation',
                                          accessToken: auth.accessToken!,
                                          currentUserId: auth.user?.id ?? '',
                                          otherUserName: otherName,
                                        ),
                                      );
                                      if (mounted && auth.accessToken != null) {
                                        _loadConversations(auth.accessToken!);
                                      }
                                    },
                                  ),
                                );
                              },
                            ),
                          )
            : Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const BookBridgeEmptyIllustration(
                      variant: BookBridgeEmptyVariant.chat,
                      size: 112,
                    ),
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
    required this.currentUserId,
    required this.otherUserName,
  });

  final String conversationId;
  final String title;
  final String accessToken;
  final String currentUserId;
  final String otherUserName;

  @override
  ConsumerState<_ChatSheet> createState() => _ChatSheetState();
}

class _ChatSheetState extends ConsumerState<_ChatSheet> {
  final TextEditingController _controller = TextEditingController();
  late final ChatSocketService _socketService;
  StreamSubscription<Map<String, dynamic>>? _msgSub;
  List<dynamic> _messages = [];
  bool _loading = true;
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    _socketService = ref.read(chatSocketServiceProvider);
    _socketService.ensureConnected(widget.accessToken);
    _socketService.joinConversation(widget.conversationId);
    _msgSub = _socketService.messageStream.listen((incoming) {
      if (incoming['conversationId']?.toString() != widget.conversationId) return;
      final incomingId = incoming['id']?.toString();
      if (!mounted) return;
      setState(() {
        final alreadyPresent =
            incomingId != null && _messages.any((m) => (m as Map)['id']?.toString() == incomingId);
        if (!alreadyPresent) {
          _messages = [..._messages, incoming];
        }
      });
      _socketService.markRead(widget.conversationId);
    });
    _load();
  }

  @override
  void dispose() {
    _socketService.leaveConversation(widget.conversationId);
    _msgSub?.cancel();
    _controller.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final api = ref.read(apiClientProvider);
      final socket = ref.read(chatSocketServiceProvider);
      final rows = await api.getConversationMessages(widget.accessToken, widget.conversationId);
      for (final row in rows) {
        if (row is Map) socket.rememberMessageId(row['id']?.toString());
      }
      await api.markConversationRead(widget.accessToken, widget.conversationId).catchError((_) {});
      socket.markRead(widget.conversationId);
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
      final socket = ref.read(chatSocketServiceProvider);
      final ackMsg = await socket.sendMessage(widget.conversationId, text);
      if (ackMsg != null) {
        _controller.clear();
        if (mounted) {
          setState(() {
            final id = ackMsg['id']?.toString();
            final exists = id != null && _messages.any((m) => (m as Map)['id']?.toString() == id);
            if (!exists) _messages = [..._messages, ackMsg];
          });
        }
        return;
      }

      final created = await ref
          .read(apiClientProvider)
          .sendChatMessage(widget.accessToken, widget.conversationId, text);
      socket.rememberMessageId(created['id']?.toString());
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
        height: 440,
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
                            final text =
                                msg['messageText']?.toString() ?? msg['body']?.toString() ?? '';
                            final sender = (msg['sender'] as Map<String, dynamic>?) ?? {};
                            final isMine = widget.currentUserId.isNotEmpty &&
                                msg['senderId']?.toString() == widget.currentUserId;
                            final senderName = isMine
                                ? 'You'
                                : ((sender['profile'] as Map<String, dynamic>?)?['name'] ??
                                        sender['name'] ??
                                        widget.otherUserName)
                                    .toString();
                            return ListTile(
                              dense: true,
                              title: Text(text),
                              subtitle: Text(senderName),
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
