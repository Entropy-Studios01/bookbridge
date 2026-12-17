import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';

class AuthSessionState {
  const AuthSessionState({
    this.accessToken,
    this.refreshToken,
    this.user,
    this.isLoading = false,
    this.error,
  });

  final String? accessToken;
  final String? refreshToken;
  final UserSummaryModel? user;
  final bool isLoading;
  final String? error;

  bool get isAuthenticated => accessToken != null && user != null;
}

class AuthNotifier extends Notifier<AuthSessionState> {
  final _api = BookBridgeApiClient();

  @override
  AuthSessionState build() => const AuthSessionState();

  Future<bool> login(String email, String password) async {
    state = const AuthSessionState(isLoading: true);
    try {
      final data = await _api.login(email, password);
      state = AuthSessionState(
        accessToken: data['accessToken']?.toString(),
        refreshToken: data['refreshToken']?.toString(),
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
      state = AuthSessionState(
        accessToken: data['accessToken']?.toString(),
        refreshToken: data['refreshToken']?.toString(),
        user: UserSummaryModel.fromJson(data['user'] as Map<String, dynamic>),
      );
      return true;
    } catch (err) {
      state = AuthSessionState(error: err.toString());
      return false;
    }
  }

  Future<bool> refreshSession() async {
    final refresh = state.refreshToken;
    if (refresh == null || refresh.isEmpty) return false;
    try {
      final data = await _api.refreshTokens(refresh);
      state = AuthSessionState(
        accessToken: data['accessToken']?.toString(),
        refreshToken: data['refreshToken']?.toString(),
        user: UserSummaryModel.fromJson(data['user'] as Map<String, dynamic>),
      );
      return true;
    } catch (_) {
      state = const AuthSessionState();
      return false;
    }
  }

  void logout() {
    state = const AuthSessionState();
  }
}

final apiClientProvider = Provider<BookBridgeApiClient>((ref) => BookBridgeApiClient());

final authSessionProvider = NotifierProvider<AuthNotifier, AuthSessionState>(
  AuthNotifier.new,
);
