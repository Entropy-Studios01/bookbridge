import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config/app_config.dart';

class ApiException implements Exception {
  ApiException(this.message, {this.statusCode = 0});
  final String message;
  final int statusCode;

  @override
  String toString() => message;
}

class ListingModel {
  ListingModel({
    required this.id,
    required this.listingType,
    required this.status,
    required this.title,
    required this.author,
    required this.subject,
    required this.condition,
    required this.description,
    required this.city,
    required this.state,
    required this.negotiable,
    required this.pickupAvailable,
    required this.shippingAvailable,
    required this.ownerId,
    required this.ownerName,
    required this.ownerVerified,
    this.priceInr,
    this.language = 'English',
    this.edition,
    this.isbn,
    this.wantedExchangeNotes,
    this.imageUrls = const [],
  });

  factory ListingModel.fromJson(Map<String, dynamic> json) {
    final owner = (json['owner'] as Map<String, dynamic>?) ?? {};
    final images = (json['images'] as List<dynamic>?) ?? [];
    return ListingModel(
      id: json['id']?.toString() ?? '',
      listingType: json['listingType']?.toString() ?? 'SALE',
      status: json['status']?.toString() ?? 'AVAILABLE',
      title: json['title']?.toString() ?? '',
      author: json['author']?.toString() ?? '',
      subject: json['subject']?.toString() ?? '',
      condition: json['condition']?.toString() ?? 'GOOD',
      description: json['description']?.toString() ?? '',
      city: json['city']?.toString() ?? '',
      state: json['state']?.toString() ?? '',
      priceInr: json['priceInr'] is num ? (json['priceInr'] as num).toInt() : null,
      negotiable: json['negotiable'] == true,
      pickupAvailable: json['pickupAvailable'] != false,
      shippingAvailable: json['shippingAvailable'] == true,
      language: json['language']?.toString() ?? 'English',
      edition: json['edition']?.toString(),
      isbn: json['isbn']?.toString(),
      wantedExchangeNotes: json['wantedExchangeNotes']?.toString(),
      ownerId: owner['id']?.toString() ?? '',
      ownerName: owner['name']?.toString() ?? 'Reader',
      ownerVerified: owner['emailVerified'] == true,
      imageUrls: images
          .map((e) => (e as Map<String, dynamic>)['imageUrl']?.toString() ?? '')
          .where((u) => u.isNotEmpty)
          .toList(),
    );
  }

  final String id;
  final String listingType;
  final String status;
  final String title;
  final String author;
  final String subject;
  final String condition;
  final String description;
  final String city;
  final String state;
  final int? priceInr;
  final bool negotiable;
  final bool pickupAvailable;
  final bool shippingAvailable;
  final String language;
  final String? edition;
  final String? isbn;
  final String? wantedExchangeNotes;
  final String ownerId;
  final String ownerName;
  final bool ownerVerified;
  final List<String> imageUrls;
}

class UserSummaryModel {
  UserSummaryModel({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.city,
    this.state,
  });

  factory UserSummaryModel.fromJson(Map<String, dynamic> json) {
    return UserSummaryModel(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      role: json['role']?.toString() ?? 'USER',
      city: json['city']?.toString(),
      state: json['state']?.toString(),
    );
  }

  final String id;
  final String name;
  final String email;
  final String role;
  final String? city;
  final String? state;
}

class BookBridgeApiClient {
  Future<Map<String, dynamic>> checkHealth() async {
    final res = await http
        .get(Uri.parse('${AppConfig.apiBaseUrl}/health'))
        .timeout(const Duration(seconds: 5));
    if (res.statusCode != 200) {
      throw ApiException('Health check returned ${res.statusCode}', statusCode: res.statusCode);
    }
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> checkReadiness() async {
    final res = await http
        .get(Uri.parse('${AppConfig.apiBaseUrl}/health/ready'))
        .timeout(const Duration(seconds: 5));
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<List<ListingModel>> discoverListings({
    String? q,
    String? listingType,
    String? condition,
    String sort = 'newest',
    int limit = 20,
  }) async {
    final params = <String, String>{'sort': sort, 'limit': '$limit'};
    if (q != null && q.trim().isNotEmpty) params['q'] = q.trim();
    if (listingType != null && listingType != 'ALL') params['listingType'] = listingType;
    if (condition != null && condition.isNotEmpty) params['condition'] = condition;

    final uri = Uri.parse('${AppConfig.apiBaseUrl}/listings').replace(queryParameters: params);
    final data = await _sendJson('GET', uri);
    final items = (data['items'] as List<dynamic>?) ?? [];
    return items.map((e) => ListingModel.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<ListingModel> getListing(String id) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/listings/$id');
    final data = await _sendJson('GET', uri);
    return ListingModel.fromJson(data);
  }

  Future<Map<String, dynamic>> login(String email, String password) {
    return _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/auth/login'),
      body: {'email': email, 'password': password},
    );
  }

  Future<Map<String, dynamic>> register({
    required String name,
    required String email,
    required String password,
    String? city,
    String? state,
  }) {
    return _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/auth/register'),
      body: {
        'name': name,
        'email': email,
        'password': password,
        if (city != null && city.isNotEmpty) 'city': city,
        if (state != null && state.isNotEmpty) 'state': state,
      },
    );
  }

  Future<ListingModel> createListing(
    String accessToken,
    Map<String, dynamic> payload,
  ) async {
    final data = await _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/listings'),
      token: accessToken,
      body: payload,
    );
    return ListingModel.fromJson(data);
  }

  Future<void> createRequest({
    required String accessToken,
    required String listingId,
    required String fulfilmentMethod,
    String? note,
  }) async {
    await _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/listings/$listingId/requests'),
      token: accessToken,
      body: {
        'fulfilmentMethod': fulfilmentMethod,
        if (note != null && note.isNotEmpty) 'note': note,
      },
    );
  }

  Future<List<dynamic>> getConversations(String accessToken) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/conversations');
    final res = await http
        .get(uri, headers: {'Authorization': 'Bearer $accessToken'})
        .timeout(const Duration(seconds: 8));
    if (res.statusCode >= 400) {
      throw _parseError(res);
    }
    return jsonDecode(res.body) as List<dynamic>;
  }

  Future<Map<String, dynamic>> _sendJson(
    String method,
    Uri uri, {
    String? token,
    Map<String, dynamic>? body,
  }) async {
    final headers = <String, String>{
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };

    late http.Response res;
    try {
      if (method == 'GET') {
        res = await http.get(uri, headers: headers).timeout(const Duration(seconds: 8));
      } else if (method == 'POST') {
        res = await http
            .post(uri, headers: headers, body: jsonEncode(body ?? {}))
            .timeout(const Duration(seconds: 8));
      } else {
        throw ApiException('Unsupported method $method');
      }
    } catch (err) {
      if (err is ApiException) rethrow;
      throw ApiException('Unable to reach API at ${AppConfig.apiBaseUrl}');
    }

    if (res.statusCode >= 400) {
      throw _parseError(res);
    }

    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  ApiException _parseError(http.Response res) {
    try {
      final decoded = jsonDecode(res.body) as Map<String, dynamic>;
      final msg = decoded['message'];
      final text = msg is List ? msg.join(', ') : (msg?.toString() ?? 'Request failed');
      return ApiException(text, statusCode: res.statusCode);
    } catch (_) {
      return ApiException('Request failed (${res.statusCode})', statusCode: res.statusCode);
    }
  }
}
