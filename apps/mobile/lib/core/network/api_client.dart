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
    required this.roles,
    this.city,
    this.state,
  });

  factory UserSummaryModel.fromJson(Map<String, dynamic> json) {
    final rawRoles = (json['roles'] as List<dynamic>?) ?? const ['BUYER'];
    return UserSummaryModel(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      roles: rawRoles.map((r) => r.toString()).toList(),
      city: json['city']?.toString(),
      state: json['state']?.toString(),
    );
  }

  final String id;
  final String name;
  final String email;
  final List<String> roles;
  final String? city;
  final String? state;
}

class BookBridgeApiClient {
  BookBridgeApiClient({http.Client? httpClient}) : _client = httpClient ?? http.Client();

  final http.Client _client;

  Future<Map<String, dynamic>> checkHealth() async {
    final res = await _client
        .get(Uri.parse('${AppConfig.apiBaseUrl}/health'))
        .timeout(const Duration(seconds: 5));
    if (res.statusCode != 200) {
      throw ApiException('Health check returned ${res.statusCode}', statusCode: res.statusCode);
    }
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> checkReadiness() async {
    final res = await _client
        .get(Uri.parse('${AppConfig.apiBaseUrl}/health/ready'))
        .timeout(const Duration(seconds: 5));
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<List<ListingModel>> discoverListings({
    String? q,
    String? listingType,
    String? condition,
    String? collegeId,
    String sort = 'newest',
    int limit = 20,
  }) async {
    final params = <String, String>{'sort': sort, 'limit': '$limit'};
    if (q != null && q.trim().isNotEmpty) params['q'] = q.trim();
    if (listingType != null && listingType != 'ALL') params['listingType'] = listingType;
    if (condition != null && condition.isNotEmpty) params['condition'] = condition;
    if (collegeId != null && collegeId.isNotEmpty) params['collegeId'] = collegeId;

    final uri = Uri.parse('${AppConfig.apiBaseUrl}/listings').replace(queryParameters: params);
    final data = await _sendJson('GET', uri);
    final items = (data['items'] as List<dynamic>?) ?? [];
    return items.map((e) => ListingModel.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<ListingModel> getListing(String id, {String? accessToken}) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/listings/$id');
    final data = await _sendJson('GET', uri, token: accessToken);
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

  Future<List<dynamic>> getColleges({String? q}) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/colleges')
        .replace(queryParameters: q != null && q.isNotEmpty ? {'q': q} : null);
    final data = await _sendJson('GET', uri);
    return (data['items'] as List<dynamic>?) ?? [];
  }

  Future<Map<String, dynamic>> getMyDashboard(String accessToken) {
    return _sendJson(
      'GET',
      Uri.parse('${AppConfig.apiBaseUrl}/me/dashboard'),
      token: accessToken,
    );
  }

  Future<List<ListingModel>> getRecentlyViewed(String accessToken) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/me/recently-viewed');
    final res = await http
        .get(uri, headers: {'Authorization': 'Bearer $accessToken'})
        .timeout(const Duration(seconds: 8));
    if (res.statusCode >= 400) {
      throw _parseError(res);
    }
    final rows = jsonDecode(res.body) as List<dynamic>;
    return rows.map((e) => ListingModel.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<List<dynamic>> getMyRequests(String accessToken) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/me/requests');
    final res = await http
        .get(uri, headers: {'Authorization': 'Bearer $accessToken'})
        .timeout(const Duration(seconds: 8));
    if (res.statusCode >= 400) {
      throw _parseError(res);
    }
    return jsonDecode(res.body) as List<dynamic>;
  }

  Future<Map<String, dynamic>> startOrGetConversation(
    String accessToken,
    String listingId,
  ) {
    return _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/conversations'),
      token: accessToken,
      body: {'listingId': listingId},
    );
  }

  Future<List<dynamic>> getConversationMessages(
    String accessToken,
    String conversationId,
  ) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/conversations/$conversationId/messages');
    final res = await http
        .get(uri, headers: {'Authorization': 'Bearer $accessToken'})
        .timeout(const Duration(seconds: 8));
    if (res.statusCode >= 400) {
      throw _parseError(res);
    }
    return jsonDecode(res.body) as List<dynamic>;
  }

  Future<Map<String, dynamic>> sendChatMessage(
    String accessToken,
    String conversationId,
    String messageText,
  ) {
    return _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/conversations/$conversationId/messages'),
      token: accessToken,
      body: {'messageText': messageText},
    );
  }

  Future<void> markConversationRead(String accessToken, String conversationId) async {
    await _sendJson(
      'PATCH',
      Uri.parse('${AppConfig.apiBaseUrl}/conversations/$conversationId/read'),
      token: accessToken,
    );
  }

  Future<Map<String, dynamic>> refreshTokens(String refreshToken) {
    return _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/auth/refresh'),
      body: {'refreshToken': refreshToken},
    );
  }

  Future<Map<String, dynamic>> getMyProfile(String accessToken) {
    return _sendJson(
      'GET',
      Uri.parse('${AppConfig.apiBaseUrl}/me/profile'),
      token: accessToken,
    );
  }

  Future<void> logout(String accessToken, String refreshToken) async {
    await _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/auth/logout'),
      token: accessToken,
      body: {'refreshToken': refreshToken},
    );
  }

  Future<Map<String, dynamic>> updateOrderStatus(
    String accessToken,
    String orderId,
    String status, {
    String? reason,
  }) {
    return _sendJson(
      'PATCH',
      Uri.parse('${AppConfig.apiBaseUrl}/requests/$orderId/status'),
      token: accessToken,
      body: {
        'status': status,
        if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
      },
    );
  }

  Future<List<dynamic>> getNotifications(String accessToken) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/me/notifications');
    final res = await http
        .get(uri, headers: {'Authorization': 'Bearer $accessToken'})
        .timeout(const Duration(seconds: 8));
    if (res.statusCode >= 400) {
      throw _parseError(res);
    }
    return jsonDecode(res.body) as List<dynamic>;
  }

  Future<void> markNotificationRead(String accessToken, String notificationId) async {
    await _sendJson(
      'PATCH',
      Uri.parse('${AppConfig.apiBaseUrl}/me/notifications/$notificationId/read'),
      token: accessToken,
    );
  }

  Future<List<dynamic>> getMyStudentVerifications(String accessToken) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/me/student-verification');
    final res = await http
        .get(uri, headers: {'Authorization': 'Bearer $accessToken'})
        .timeout(const Duration(seconds: 8));
    if (res.statusCode >= 400) {
      throw _parseError(res);
    }
    return jsonDecode(res.body) as List<dynamic>;
  }

  Future<Map<String, dynamic>> submitStudentVerification(
    String accessToken, {
    String? collegeId,
    String? studentEmail,
    String? enrollmentNumber,
  }) {
    return _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/me/student-verification'),
      token: accessToken,
      body: {
        if (collegeId != null && collegeId.isNotEmpty) 'collegeId': collegeId,
        if (studentEmail != null && studentEmail.trim().isNotEmpty)
          'studentEmail': studentEmail.trim(),
        if (enrollmentNumber != null && enrollmentNumber.trim().isNotEmpty)
          'enrollmentNumber': enrollmentNumber.trim(),
      },
    );
  }

  Future<List<ListingModel>> getRecommendations({String? accessToken, int limit = 6}) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/listings/recommendations')
        .replace(queryParameters: {'limit': '$limit'});
    final headers = <String, String>{
      if (accessToken != null && accessToken.isNotEmpty) 'Authorization': 'Bearer $accessToken',
    };
    final res = await http.get(uri, headers: headers).timeout(const Duration(seconds: 8));
    if (res.statusCode >= 400) {
      throw _parseError(res);
    }
    final rows = jsonDecode(res.body) as List<dynamic>;
    return rows.map((e) => ListingModel.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<Map<String, dynamic>> lookupBookByIsbn(String isbn) {
    return _sendJson(
      'GET',
      Uri.parse('${AppConfig.apiBaseUrl}/books/isbn/${Uri.encodeComponent(isbn.trim())}'),
    );
  }

  Future<Map<String, dynamic>> suggestListingMetadata(
    String accessToken, {
    required String title,
    String? author,
    String? condition,
    String? isbn,
  }) {
    return _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/listings/suggest-metadata'),
      token: accessToken,
      body: {
        'title': title,
        if (author != null && author.trim().isNotEmpty) 'author': author.trim(),
        if (condition != null && condition.isNotEmpty) 'condition': condition,
        if (isbn != null && isbn.trim().isNotEmpty) 'isbn': isbn.trim(),
      },
    );
  }

  Future<void> markAllNotificationsRead(String accessToken) async {
    await _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/me/notifications/read-all'),
      token: accessToken,
    );
  }

  Future<Map<String, dynamic>> submitReview(
    String accessToken, {
    required String orderRequestId,
    required int rating,
    String? comment,
  }) {
    return _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/reviews'),
      token: accessToken,
      body: {
        'orderRequestId': orderRequestId,
        'rating': rating,
        if (comment != null && comment.trim().isNotEmpty) 'comment': comment.trim(),
      },
    );
  }

  Future<Map<String, dynamic>> submitReport(
    String accessToken, {
    required String targetType,
    required String targetId,
    required String reason,
    String? details,
  }) {
    return _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/reports'),
      token: accessToken,
      body: {
        'targetType': targetType,
        'targetId': targetId,
        'reason': reason,
        if (details != null && details.trim().isNotEmpty) 'details': details.trim(),
      },
    );
  }

  Future<void> addToWishlist(String accessToken, String listingId) async {
    await _sendJson(
      'POST',
      Uri.parse('${AppConfig.apiBaseUrl}/me/wishlist/$listingId'),
      token: accessToken,
    );
  }

  Future<void> removeFromWishlist(String accessToken, String listingId) async {
    await _sendJson(
      'DELETE',
      Uri.parse('${AppConfig.apiBaseUrl}/me/wishlist/$listingId'),
      token: accessToken,
    );
  }

  Future<List<dynamic>> getWishlist(String accessToken) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/me/wishlist');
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
        res = await _client.get(uri, headers: headers).timeout(const Duration(seconds: 8));
      } else if (method == 'POST') {
        res = await _client
            .post(uri, headers: headers, body: jsonEncode(body ?? {}))
            .timeout(const Duration(seconds: 8));
      } else if (method == 'PATCH') {
        res = await _client
            .patch(uri, headers: headers, body: body != null ? jsonEncode(body) : null)
            .timeout(const Duration(seconds: 8));
      } else if (method == 'DELETE') {
        res = await _client.delete(uri, headers: headers).timeout(const Duration(seconds: 8));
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
