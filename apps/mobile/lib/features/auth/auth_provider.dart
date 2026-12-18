import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import 'secure_token_storage.dart';

class AuthSessionState {
  const AuthSessionState({
    this.accessToken,
    this.refreshToken,
    this.user,
    this.isLoading = false,
    this.isRestoring = false,
    this.error,
  });

  final String? accessToken;
  final String? refreshToken;
  final UserSummaryModel? user;
  final bool isLoading;
  final bool isRestoring;
  final String? error;

  bool get isAuthenticated => accessToken != null && user != null;
}

class AuthNotifier extends Notifier<AuthSessionState> {
  Future<bool>? _activeRefresh;
  bool _restoredOnce = false;

  BookBridgeApiClient get _api => ref.read(apiClientProvider);
  TokenStorage get _storage => ref.read(tokenStorageProvider);

  @override
  AuthSessionState build() => const AuthSessionState();

  Future<void> restoreSession() async {
    if (_restoredOnce) return;
    _restoredOnce = true;

    final stored = await _storage.readTokens();
    if (stored == null) return;

    state = AuthSessionState(
      accessToken: stored.accessToken,
      refreshToken: stored.refreshToken,
      isRestoring: true,
    );

    try {
      final profile = await _api.getMyProfile(stored.accessToken);
      state = AuthSessionState(
        accessToken: stored.accessToken,
        refreshToken: stored.refreshToken,
        user: UserSummaryModel.fromJson(profile),
      );
    } on ApiException catch (err) {
      if (err.statusCode == 401) {
        final refreshed = await _performRefresh(stored.refreshToken);
        if (!refreshed) {
          await _storage.clearTokens();
          state = const AuthSessionState();
        }
      } else {
        // Transient network error while offline: keep tokens in secure storage for retry.
        state = AuthSessionState(
          accessToken: stored.accessToken,
          refreshToken: stored.refreshToken,
        );
      }
    } catch (_) {
      state = const AuthSessionState();
    }
  }

  Future<bool> login(String email, String password) async {
    state = const AuthSessionState(isLoading: true);
    try {
      final data = await _api.login(email, password);
      final access = data['accessToken']?.toString() ?? '';
      final refresh = data['refreshToken']?.toString() ?? '';
      await _storage.writeTokens(accessToken: access, refreshToken: refresh);
      state = AuthSessionState(
        accessToken: access,
        refreshToken: refresh,
        user: UserSummaryModel.fromJson(data['user'] as Map<String, dynamic>),
      );
      return true;
    } catch (err) {
      state = AuthSessionState(error: err.toString());
      return false;
    }
  }

  Future<bool> register({
    required String name,
    required String email,
    required String password,
    String? city,
    String? stateName,
  }) async {
    state = const AuthSessionState(isLoading: true);
    try {
      final data = await _api.register(
        name: name,
        email: email,
        password: password,
        city: city,
        state: stateName,
      );
      final access = data['accessToken']?.toString() ?? '';
      final refresh = data['refreshToken']?.toString() ?? '';
      await _storage.writeTokens(accessToken: access, refreshToken: refresh);
      state = AuthSessionState(
        accessToken: access,
        refreshToken: refresh,
        user: UserSummaryModel.fromJson(data['user'] as Map<String, dynamic>),
      );
      return true;
    } catch (err) {
      state = AuthSessionState(error: err.toString());
      return false;
    }
  }

  Future<bool> refreshSession() async {
    final refresh = state.refreshToken ?? (await _storage.readTokens())?.refreshToken;
    if (refresh == null || refresh.isEmpty) return false;
    return _performRefresh(refresh);
  }

  Future<bool> _performRefresh(String refreshToken) {
    final existing = _activeRefresh;
    if (existing != null) return existing;

    final completer = Completer<bool>();
    _activeRefresh = completer.future;

    () async {
      try {
        final data = await _api.refreshTokens(refreshToken);
        final access = data['accessToken']?.toString() ?? '';
        final refresh = data['refreshToken']?.toString() ?? '';
        await _storage.writeTokens(accessToken: access, refreshToken: refresh);
        state = AuthSessionState(
          accessToken: access,
          refreshToken: refresh,
          user: UserSummaryModel.fromJson(data['user'] as Map<String, dynamic>),
        );
        completer.complete(true);
      } catch (_) {
        await _storage.clearTokens();
        state = const AuthSessionState();
        completer.complete(false);
      } finally {
        _activeRefresh = null;
      }
    }();

    return completer.future;
  }

  Future<T> runAuthorized<T>(Future<T> Function(String accessToken) action) async {
    final token = state.accessToken;
    if (token == null || token.isEmpty) {
      throw ApiException('Authentication required', statusCode: 401);
    }
    try {
      return await action(token);
    } on ApiException catch (err) {
      if (err.statusCode != 401) rethrow;
      final refreshed = await refreshSession();
      final nextToken = state.accessToken;
      if (!refreshed || nextToken == null || nextToken.isEmpty) {
        rethrow;
      }
      return action(nextToken);
    }
  }

  void updateProfileState(Map<String, dynamic> profileJson) {
    if (state.accessToken == null) return;
    state = AuthSessionState(
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
      user: UserSummaryModel.fromJson(profileJson),
    );
  }

  Future<void> refreshProfile() async {
    if (!state.isAuthenticated) return;
    final profile = await runAuthorized((token) => _api.getMyProfile(token));
    updateProfileState(profile);
  }

  Future<void> logout() async {
    final access = state.accessToken;
    final refresh = state.refreshToken;
    state = const AuthSessionState();
    await _storage.clearTokens();
    if (access != null && refresh != null && access.isNotEmpty && refresh.isNotEmpty) {
      await _api.logout(access, refresh).catchError((_) {});
    }
  }
}

final apiClientProvider = Provider<BookBridgeApiClient>((ref) => BookBridgeApiClient());

final tokenStorageProvider = Provider<TokenStorage>((ref) => FlutterSecureTokenStorage());

final authSessionProvider = NotifierProvider<AuthNotifier, AuthSessionState>(
  AuthNotifier.new,
);
