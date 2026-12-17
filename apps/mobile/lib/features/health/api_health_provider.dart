import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:http/http.dart' as http;
import '../../core/config/app_config.dart';

class ApiHealthState {
  const ApiHealthState({
    this.isLoading = false,
    this.status,
    this.environment,
    this.errorMessage,
  });

  final bool isLoading;
  final String? status;
  final String? environment;
  final String? errorMessage;

  bool get isHealthy => status == 'ok';
}

class ApiHealthNotifier extends Notifier<ApiHealthState> {
  @override
  ApiHealthState build() => const ApiHealthState();

  Future<void> checkHealth() async {
    state = const ApiHealthState(isLoading: true);
    try {
      final uri = Uri.parse('${AppConfig.apiBaseUrl}/health');
      final response = await http.get(uri).timeout(const Duration(seconds: 5));
      if (response.statusCode == 200) {
        final jsonMap = jsonDecode(response.body) as Map<String, dynamic>;
        state = ApiHealthState(
          status: jsonMap['status']?.toString(),
          environment: jsonMap['environment']?.toString(),
        );
      } else {
        state = ApiHealthState(
          errorMessage: 'API returned status ${response.statusCode}',
        );
      }
    } catch (error) {
      state = ApiHealthState(
        errorMessage: 'Could not reach API at ${AppConfig.apiBaseUrl} ($error)',
      );
    }
  }
}

final apiHealthProvider = NotifierProvider<ApiHealthNotifier, ApiHealthState>(
  ApiHealthNotifier.new,
);
