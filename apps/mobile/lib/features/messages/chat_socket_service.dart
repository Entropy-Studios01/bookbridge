import 'dart:async';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../../core/config/app_config.dart';

enum ChatSocketStatus { disconnected, connecting, connected, reconnecting }

class ChatSocketService {
  io.Socket? _socket;
  String? _activeToken;
  final Set<String> _seenMessageIds = {};
  final Set<String> _joinedConversations = {};
  final _statusController = StreamController<ChatSocketStatus>.broadcast();
  final _messageController = StreamController<Map<String, dynamic>>.broadcast();

  ChatSocketStatus _status = ChatSocketStatus.disconnected;
  ChatSocketStatus get status => _status;
  Stream<ChatSocketStatus> get statusStream => _statusController.stream;
  Stream<Map<String, dynamic>> get messageStream => _messageController.stream;

  void ensureConnected(String accessToken) {
    if (_socket != null && _activeToken == accessToken) {
      if (!_socket!.connected && _status == ChatSocketStatus.disconnected) {
        _setStatus(ChatSocketStatus.connecting);
        _socket!.connect();
      }
      return;
    }

    disconnect();
    _activeToken = accessToken;
    _setStatus(ChatSocketStatus.connecting);

    final socket = io.io(
      '${AppConfig.apiOrigin}/chat',
      io.OptionBuilder()
          .setTransports(['websocket', 'polling'])
          .setAuth({'token': accessToken})
          .enableReconnection()
          .setReconnectionAttempts(20)
          .disableAutoConnect()
          .build(),
    );

    socket.onConnect((_) {
      _setStatus(ChatSocketStatus.connected);
      for (final convId in _joinedConversations) {
        socket.emit('conversation:join', {'conversationId': convId});
      }
    });
    socket.onDisconnect((_) => _setStatus(ChatSocketStatus.disconnected));
    socket.onReconnectAttempt((_) => _setStatus(ChatSocketStatus.reconnecting));
    socket.onConnectError((_) => _setStatus(ChatSocketStatus.disconnected));
    socket.onError((_) {});

    socket.on('message:new', (raw) {
      if (raw is Map) {
        final msg = Map<String, dynamic>.from(raw);
        final id = msg['id']?.toString();
        if (id != null && id.isNotEmpty) {
          if (_seenMessageIds.contains(id)) return;
          _seenMessageIds.add(id);
        }
        _messageController.add(msg);
      }
    });

    _socket = socket;
    socket.connect();
  }

  void joinConversation(String conversationId) {
    if (conversationId.isEmpty) return;
    _joinedConversations.add(conversationId);
    if (_socket?.connected == true) {
      _socket!.emit('conversation:join', {'conversationId': conversationId});
    }
  }

  void leaveConversation(String conversationId) {
    _joinedConversations.remove(conversationId);
  }

  void markRead(String conversationId) {
    if (_socket?.connected == true) {
      _socket!.emit('conversation:read', {'conversationId': conversationId});
    }
  }

  Future<Map<String, dynamic>?> sendMessage(String conversationId, String messageText) async {
    final socket = _socket;
    if (socket == null || !socket.connected) return null;

    final completer = Completer<Map<String, dynamic>?>();
    final timer = Timer(const Duration(seconds: 4), () {
      if (!completer.isCompleted) completer.complete(null);
    });

    socket.emitWithAck(
      'message:send',
      {'conversationId': conversationId, 'messageText': messageText},
      ack: (dynamic response) {
        timer.cancel();
        if (!completer.isCompleted) {
          if (response is Map) {
            final msg = Map<String, dynamic>.from(response);
            final id = msg['id']?.toString();
            if (id != null && id.isNotEmpty) _seenMessageIds.add(id);
            completer.complete(msg);
          } else {
            completer.complete(null);
          }
        }
      },
    );

    return completer.future;
  }

  void rememberMessageId(String? id) {
    if (id != null && id.isNotEmpty) {
      _seenMessageIds.add(id);
    }
  }

  void _setStatus(ChatSocketStatus next) {
    _status = next;
    if (!_statusController.isClosed) {
      _statusController.add(next);
    }
  }

  void disconnect() {
    _socket?.dispose();
    _socket = null;
    _activeToken = null;
    _seenMessageIds.clear();
    _joinedConversations.clear();
    _setStatus(ChatSocketStatus.disconnected);
  }

  void dispose() {
    disconnect();
    _statusController.close();
    _messageController.close();
  }
}
