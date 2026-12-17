import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class StoredAuthTokens {
  const StoredAuthTokens({required this.accessToken, required this.refreshToken});

  final String accessToken;
  final String refreshToken;
}

abstract class TokenStorage {
  Future<StoredAuthTokens?> readTokens();
  Future<void> writeTokens({required String accessToken, required String refreshToken});
  Future<void> clearTokens();
}

class FlutterSecureTokenStorage implements TokenStorage {
  FlutterSecureTokenStorage([FlutterSecureStorage? storage])
      : _storage = storage ?? const FlutterSecureStorage();

  static const _accessKey = 'bb_secure_access_token';
  static const _refreshKey = 'bb_secure_refresh_token';

  final FlutterSecureStorage _storage;

  @override
  Future<StoredAuthTokens?> readTokens() async {
    try {
      final access = await _storage.read(key: _accessKey);
      final refresh = await _storage.read(key: _refreshKey);
      if (access == null || access.isEmpty || refresh == null || refresh.isEmpty) {
        return null;
      }
      return StoredAuthTokens(accessToken: access, refreshToken: refresh);
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }

  @override
  Future<void> writeTokens({required String accessToken, required String refreshToken}) async {
    try {
      await Future.wait([
        _storage.write(key: _accessKey, value: accessToken),
        _storage.write(key: _refreshKey, value: refreshToken),
      ]);
    } on MissingPluginException {
      // Headless widget tests without platform channels ignore secure persistence safely.
    }
  }

  @override
  Future<void> clearTokens() async {
    try {
      await Future.wait([
        _storage.delete(key: _accessKey),
        _storage.delete(key: _refreshKey),
      ]);
    } on MissingPluginException {
      // Headless widget tests without platform channels ignore secure cleanup safely.
    }
  }
}

class InMemoryTokenStorage implements TokenStorage {
  StoredAuthTokens? _tokens;

  @override
  Future<StoredAuthTokens?> readTokens() async => _tokens;

  @override
  Future<void> writeTokens({required String accessToken, required String refreshToken}) async {
    _tokens = StoredAuthTokens(accessToken: accessToken, refreshToken: refreshToken);
  }

  @override
  Future<void> clearTokens() async {
    _tokens = null;
  }
}
