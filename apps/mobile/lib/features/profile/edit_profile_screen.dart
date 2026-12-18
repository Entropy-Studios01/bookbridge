import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/config/app_config.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/image_upload_helper.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';

class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _bioController = TextEditingController();
  final _cityController = TextEditingController();
  final _stateController = TextEditingController();
  final _interestsController = TextEditingController();

  String _preferredLanguage = 'en';
  bool _emailNotifications = true;
  bool _inAppNotifications = true;
  String? _avatarUrl;
  bool _clearAvatar = false;
  Uint8List? _pendingAvatarBytes;
  String? _pendingAvatarFilename;

  bool _loading = true;
  bool _saving = false;
  String? _error;

  static const _languages = <MapEntry<String, String>>[
    MapEntry('en', 'English'),
    MapEntry('hi', 'Hindi'),
    MapEntry('mr', 'Marathi'),
    MapEntry('ta', 'Tamil'),
    MapEntry('te', 'Telugu'),
    MapEntry('bn', 'Bengali'),
  ];

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _bioController.dispose();
    _cityController.dispose();
    _stateController.dispose();
    _interestsController.dispose();
    super.dispose();
  }

  Future<void> _loadProfile() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final authNotifier = ref.read(authSessionProvider.notifier);
      final api = ref.read(apiClientProvider);
      final data = await authNotifier.runAuthorized((token) => api.getMyProfile(token));
      if (!mounted) return;
      _nameController.text = data['name']?.toString() ?? '';
      _bioController.text = data['bio']?.toString() ?? '';
      _cityController.text = data['city']?.toString() ?? '';
      _stateController.text = data['state']?.toString() ?? '';
      final rawInterests = (data['interests'] as List<dynamic>?) ?? const [];
      _interestsController.text = rawInterests.map((e) => e.toString()).join(', ');
      final lang = data['preferredLanguage']?.toString() ?? 'en';
      _preferredLanguage = _languages.any((l) => l.key == lang) ? lang : 'en';
      _emailNotifications = data['emailNotifications'] != false;
      _inAppNotifications = data['inAppNotifications'] != false;
      _avatarUrl = data['avatarUrl']?.toString();
      authNotifier.updateProfileState(data);
    } on ApiException catch (err) {
      if (err.statusCode == 401 && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Session expired. Please sign in again.')),
        );
        context.push('/auth');
        return;
      }
      if (mounted) setState(() => _error = err.message);
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _pickAvatar() async {
    if (_saving) return;
    final picked = await ImageUploadHelper.showSourcePicker(context);
    if (picked == null || !mounted) return;
    setState(() {
      _pendingAvatarBytes = picked.bytes;
      _pendingAvatarFilename = picked.filename;
      _clearAvatar = false;
      _error = null;
    });
  }

  Future<void> _save() async {
    if (_saving) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() {
      _saving = true;
      _error = null;
    });

    try {
      final authNotifier = ref.read(authSessionProvider.notifier);
      final api = ref.read(apiClientProvider);

      Map<String, dynamic> latestProfile;

      if (_pendingAvatarBytes != null && _pendingAvatarFilename != null) {
        await authNotifier.runAuthorized(
          (token) => api.uploadMyAvatar(
            token,
            bytes: _pendingAvatarBytes!,
            filename: _pendingAvatarFilename!,
          ),
        );
      }

      final interests = _interestsController.text
          .split(',')
          .map((e) => e.trim())
          .where((e) => e.isNotEmpty)
          .toSet()
          .toList();

      final payload = <String, dynamic>{
        'name': _nameController.text.trim(),
        'bio': _bioController.text.trim(),
        'city': _cityController.text.trim(),
        'state': _stateController.text.trim(),
        'preferredLanguage': _preferredLanguage,
        'interests': interests,
        'emailNotifications': _emailNotifications,
        'inAppNotifications': _inAppNotifications,
        if (_clearAvatar) 'avatarUrl': '',
      };

      latestProfile = await authNotifier.runAuthorized(
        (token) => api.updateMyProfile(token, payload),
      );
      authNotifier.updateProfileState(latestProfile);

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile updated successfully')),
      );
      context.pop(true);
    } on ApiException catch (err) {
      if (err.statusCode == 401 && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Session expired. Please sign in again.')),
        );
        context.push('/auth');
        return;
      }
      if (mounted) setState(() => _error = err.message);
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final resolvedAvatar = _clearAvatar ? null : AppConfig.resolveMediaUrl(_avatarUrl);

    return Scaffold(
      appBar: AppBar(title: const Text('Edit Profile')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : SafeArea(
              child: Form(
                key: _formKey,
                child: ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    if (_error != null) ...[
                      BookBridgeNoticeBanner(message: _error!, isError: true),
                      const SizedBox(height: 12),
                    ],
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Row(
                          children: [
                            CircleAvatar(
                              radius: 34,
                              backgroundColor: BookBridgeColors.forestTealLight,
                              backgroundImage: _pendingAvatarBytes != null
                                  ? MemoryImage(_pendingAvatarBytes!)
                                  : resolvedAvatar != null
                                      ? NetworkImage(resolvedAvatar) as ImageProvider
                                      : null,
                              child: (_pendingAvatarBytes == null && resolvedAvatar == null)
                                  ? const Icon(
                                      Icons.person,
                                      size: 32,
                                      color: BookBridgeColors.forestTeal,
                                    )
                                  : null,
                            ),
                            const SizedBox(width: 16),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'Profile Photo',
                                    style: TextStyle(fontWeight: FontWeight.w700),
                                  ),
                                  const SizedBox(height: 4),
                                  const Text(
                                    'JPEG, PNG, or WebP up to 5 MB',
                                    style: TextStyle(fontSize: 12, color: BookBridgeColors.inkMuted),
                                  ),
                                  const SizedBox(height: 8),
                                  Wrap(
                                    spacing: 8,
                                    children: [
                                      OutlinedButton.icon(
                                        onPressed: _saving ? null : _pickAvatar,
                                        icon: const Icon(Icons.photo_camera_outlined, size: 16),
                                        label: const Text('Change'),
                                      ),
                                      if (_pendingAvatarBytes != null || resolvedAvatar != null)
                                        TextButton(
                                          onPressed: _saving
                                              ? null
                                              : () => setState(() {
                                                    _pendingAvatarBytes = null;
                                                    _pendingAvatarFilename = null;
                                                    _clearAvatar = true;
                                                  }),
                                          child: const Text('Remove'),
                                        ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      key: const ValueKey('profile_name_field'),
                      controller: _nameController,
                      decoration: const InputDecoration(labelText: 'Full Name *'),
                      validator: (v) {
                        final trimmed = v?.trim() ?? '';
                        if (trimmed.length < 2) return 'Name must be at least 2 characters';
                        if (trimmed.length > 120) return 'Name cannot exceed 120 characters';
                        return null;
                      },
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      key: const ValueKey('profile_bio_field'),
                      controller: _bioController,
                      maxLines: 3,
                      maxLength: 500,
                      decoration: const InputDecoration(
                        labelText: 'Bio (public)',
                        hintText: 'Student, reader, or book collector...',
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: TextFormField(
                            key: const ValueKey('profile_city_field'),
                            controller: _cityController,
                            decoration: const InputDecoration(labelText: 'City'),
                            validator: (v) =>
                                (v != null && v.trim().length > 100) ? 'Max 100 chars' : null,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: TextFormField(
                            key: const ValueKey('profile_state_field'),
                            controller: _stateController,
                            decoration: const InputDecoration(labelText: 'State'),
                            validator: (v) =>
                                (v != null && v.trim().length > 100) ? 'Max 100 chars' : null,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      initialValue: _preferredLanguage,
                      decoration: const InputDecoration(labelText: 'Preferred Language'),
                      items: _languages
                          .map((e) => DropdownMenuItem(value: e.key, child: Text(e.value)))
                          .toList(),
                      onChanged: (v) => setState(() => _preferredLanguage = v ?? 'en'),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      key: const ValueKey('profile_interests_field'),
                      controller: _interestsController,
                      decoration: const InputDecoration(
                        labelText: 'Reading Interests (comma-separated)',
                        hintText: 'Engineering, UPSC, Fiction',
                      ),
                    ),
                    const SizedBox(height: 12),
                    Card(
                      child: Column(
                        children: [
                          SwitchListTile(
                            title: const Text('Email Notifications'),
                            value: _emailNotifications,
                            onChanged: (v) => setState(() => _emailNotifications = v),
                          ),
                          const Divider(height: 1),
                          SwitchListTile(
                            title: const Text('In-App Notifications'),
                            value: _inAppNotifications,
                            onChanged: (v) => setState(() => _inAppNotifications = v),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),
                    FilledButton(
                      key: const ValueKey('profile_save_button'),
                      onPressed: _saving ? null : _save,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        child: Text(_saving ? 'Saving Changes...' : 'Save Changes'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}
