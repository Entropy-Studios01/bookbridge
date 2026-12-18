import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/config/app_config.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/image_upload_helper.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';

class EditListingScreen extends ConsumerStatefulWidget {
  const EditListingScreen({super.key, required this.listingId});

  final String listingId;

  @override
  ConsumerState<EditListingScreen> createState() => _EditListingScreenState();
}

class _EditListingScreenState extends ConsumerState<EditListingScreen> {
  final _formKey = GlobalKey<FormState>();

  ListingModel? _listing;
  final _titleController = TextEditingController();
  final _authorController = TextEditingController();
  final _publisherController = TextEditingController();
  final _editionController = TextEditingController();
  final _languageController = TextEditingController();
  final _subjectController = TextEditingController();
  final _courseController = TextEditingController();
  final _priceController = TextEditingController();
  final _quantityController = TextEditingController();
  final _cityController = TextEditingController();
  final _stateController = TextEditingController();
  final _wantedNotesController = TextEditingController();
  final _descController = TextEditingController();

  String _condition = 'VERY_GOOD';
  String _status = 'AVAILABLE';
  bool _negotiable = false;
  bool _pickupAvailable = true;
  bool _shippingAvailable = false;

  List<ListingImageModel> _images = [];
  bool _loading = true;
  bool _saving = false;
  bool _uploadingImage = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _titleController.dispose();
    _authorController.dispose();
    _publisherController.dispose();
    _editionController.dispose();
    _languageController.dispose();
    _subjectController.dispose();
    _courseController.dispose();
    _priceController.dispose();
    _quantityController.dispose();
    _cityController.dispose();
    _stateController.dispose();
    _wantedNotesController.dispose();
    _descController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final auth = ref.read(authSessionProvider);
      final item = await ref
          .read(apiClientProvider)
          .getListing(widget.listingId, accessToken: auth.accessToken);
      if (!mounted) return;

      final currentUserId = auth.user?.id;
      final isAdmin =
          auth.user?.roles.any((r) => r == 'ADMIN' || r == 'SUPER_ADMIN') ?? false;
      if (currentUserId != null && item.ownerId != currentUserId && !isAdmin) {
        setState(() {
          _error = 'You do not have permission to edit another user\'s listing.';
          _loading = false;
        });
        return;
      }

      _listing = item;
      _titleController.text = item.title;
      _authorController.text = item.author;
      _publisherController.text = item.publisher ?? '';
      _editionController.text = item.edition ?? '';
      _languageController.text = item.language;
      _subjectController.text = item.subject;
      _courseController.text = item.courseOrExam ?? '';
      _priceController.text = item.priceInr?.toString() ?? '';
      _quantityController.text = item.quantity.toString();
      _cityController.text = item.city;
      _stateController.text = item.state;
      _wantedNotesController.text = item.wantedExchangeNotes ?? '';
      _descController.text = item.description;
      _condition = item.condition;
      _status = item.status == 'REMOVED' ? 'AVAILABLE' : item.status;
      _negotiable = item.negotiable;
      _pickupAvailable = item.pickupAvailable;
      _shippingAvailable = item.shippingAvailable;
      _images = List<ListingImageModel>.from(item.images);
    } on ApiException catch (err) {
      if (mounted) setState(() => _error = err.message);
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _addImage() async {
    if (_uploadingImage || _saving || _listing == null) return;
    if (_images.length >= 6) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Maximum 6 photos allowed per listing')),
      );
      return;
    }

    final picked = await ImageUploadHelper.showSourcePicker(context);
    if (picked == null || !mounted) return;

    setState(() => _uploadingImage = true);
    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      final uploaded = await authNotifier.runAuthorized(
        (token) => api.uploadListingImage(
          token,
          _listing!.id,
          bytes: picked.bytes,
          filename: picked.filename,
        ),
      );
      if (!mounted) return;
      setState(() => _images = [..._images, uploaded]);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Photo added to listing')),
      );
    } on ApiException catch (err) {
      if (err.statusCode == 401 && mounted) {
        context.push('/auth');
        return;
      }
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.message)));
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    } finally {
      if (mounted) setState(() => _uploadingImage = false);
    }
  }

  Future<void> _removeImage(ListingImageModel img) async {
    if (_uploadingImage || _saving || _listing == null) return;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Remove Photo?'),
        content: const Text('Remove this photo from your book listing?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Remove')),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    setState(() => _uploadingImage = true);
    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      await authNotifier.runAuthorized(
        (token) => api.removeListingImage(token, _listing!.id, img.id),
      );
      if (!mounted) return;
      setState(() {
        _images = _images.where((e) => e.id != img.id).toList();
      });
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    } finally {
      if (mounted) setState(() => _uploadingImage = false);
    }
  }

  Future<void> _save() async {
    if (_saving || _listing == null) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() {
      _saving = true;
      _error = null;
    });

    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      final payload = <String, dynamic>{
        'title': _titleController.text.trim(),
        'author': _authorController.text.trim(),
        'publisher': _publisherController.text.trim(),
        'edition': _editionController.text.trim(),
        'language': _languageController.text.trim().isEmpty
            ? 'English'
            : _languageController.text.trim(),
        'subject': _subjectController.text.trim(),
        'courseOrExam': _courseController.text.trim(),
        'description': _descController.text.trim(),
        'condition': _condition,
        'status': _status,
        'quantity': int.tryParse(_quantityController.text.trim()) ?? 1,
        'city': _cityController.text.trim(),
        'state': _stateController.text.trim(),
        'pickupAvailable': _pickupAvailable,
        'shippingAvailable': _shippingAvailable,
        if (_listing!.listingType == 'SALE') ...{
          'priceInr': int.parse(_priceController.text.trim()),
          'negotiable': _negotiable,
        },
        if (_listing!.listingType == 'EXCHANGE')
          'wantedExchangeNotes': _wantedNotesController.text.trim(),
      };

      await authNotifier.runAuthorized(
        (token) => api.updateListing(token, _listing!.id, payload),
      );

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Listing updated successfully')),
      );
      context.pop(true);
    } on ApiException catch (err) {
      if (err.statusCode == 401 && mounted) {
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
    return Scaffold(
      appBar: AppBar(title: const Text('Edit Listing')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _listing == null
              ? Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      BookBridgeNoticeBanner(
                        message: _error ?? 'Listing not available.',
                        isError: true,
                      ),
                      const SizedBox(height: 12),
                      OutlinedButton(
                        onPressed: () => context.pop(),
                        child: const Text('Go Back'),
                      ),
                    ],
                  ),
                )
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
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      'Photos (${_images.length}/6)',
                                      style: const TextStyle(fontWeight: FontWeight.w700),
                                    ),
                                    TextButton.icon(
                                      onPressed: _uploadingImage ? null : _addImage,
                                      icon: _uploadingImage
                                          ? const SizedBox(
                                              width: 14,
                                              height: 14,
                                              child: CircularProgressIndicator(strokeWidth: 2),
                                            )
                                          : const Icon(Icons.add_a_photo_outlined, size: 16),
                                      label: Text(_uploadingImage ? 'Uploading...' : 'Add Photo'),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                if (_images.isEmpty)
                                  const Text(
                                    'No photos uploaded yet.',
                                    style: TextStyle(fontSize: 12.5, color: BookBridgeColors.inkMuted),
                                  )
                                else
                                  SizedBox(
                                    height: 112,
                                    child: ListView.separated(
                                      scrollDirection: Axis.horizontal,
                                      itemCount: _images.length,
                                      separatorBuilder: (_, _) => const SizedBox(width: 10),
                                      itemBuilder: (_, idx) {
                                        final img = _images[idx];
                                        return Stack(
                                          children: [
                                            ClipRRect(
                                              borderRadius: BorderRadius.circular(10),
                                              child: Image.network(
                                                AppConfig.resolveMediaUrl(img.imageUrl) ?? '',
                                                width: 92,
                                                height: 112,
                                                fit: BoxFit.cover,
                                                errorBuilder: (_, _, _) => Container(
                                                  width: 92,
                                                  height: 112,
                                                  color: BookBridgeColors.forestTealLight,
                                                  child: const Icon(Icons.broken_image_outlined),
                                                ),
                                              ),
                                            ),
                                            Positioned(
                                              top: 4,
                                              right: 4,
                                              child: InkWell(
                                                onTap: _uploadingImage ? null : () => _removeImage(img),
                                                child: const CircleAvatar(
                                                  radius: 12,
                                                  backgroundColor: Colors.black54,
                                                  child: Icon(Icons.close, size: 14, color: Colors.white),
                                                ),
                                              ),
                                            ),
                                          ],
                                        );
                                      },
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          key: const ValueKey('edit_listing_title'),
                          controller: _titleController,
                          decoration: const InputDecoration(labelText: 'Book Title *'),
                          validator: (v) =>
                              v == null || v.trim().length < 2 ? 'Enter book title' : null,
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          key: const ValueKey('edit_listing_author'),
                          controller: _authorController,
                          decoration: const InputDecoration(labelText: 'Author *'),
                          validator: (v) =>
                              v == null || v.trim().isEmpty ? 'Enter author name' : null,
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: TextFormField(
                                controller: _subjectController,
                                decoration: const InputDecoration(labelText: 'Subject / Category *'),
                                validator: (v) =>
                                    v == null || v.trim().length < 2 ? 'Required' : null,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: TextFormField(
                                controller: _courseController,
                                decoration: const InputDecoration(labelText: 'Course / Exam'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: DropdownButtonFormField<String>(
                                initialValue: _condition,
                                decoration: const InputDecoration(labelText: 'Condition'),
                                items: const [
                                  DropdownMenuItem(value: 'LIKE_NEW', child: Text('Like New')),
                                  DropdownMenuItem(value: 'VERY_GOOD', child: Text('Very Good')),
                                  DropdownMenuItem(value: 'GOOD', child: Text('Good')),
                                  DropdownMenuItem(value: 'ACCEPTABLE', child: Text('Acceptable')),
                                ],
                                onChanged: (v) => setState(() => _condition = v ?? 'VERY_GOOD'),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: DropdownButtonFormField<String>(
                                initialValue: _status,
                                decoration: const InputDecoration(labelText: 'Status'),
                                items: const [
                                  DropdownMenuItem(value: 'AVAILABLE', child: Text('Available')),
                                  DropdownMenuItem(value: 'RESERVED', child: Text('Reserved')),
                                  DropdownMenuItem(value: 'COMPLETED', child: Text('Completed')),
                                ],
                                onChanged: (v) => setState(() => _status = v ?? 'AVAILABLE'),
                              ),
                            ),
                          ],
                        ),
                        if (_listing!.listingType == 'SALE') ...[
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              Expanded(
                                child: TextFormField(
                                  key: const ValueKey('edit_listing_price'),
                                  controller: _priceController,
                                  keyboardType: TextInputType.number,
                                  decoration: const InputDecoration(labelText: 'Price (₹ INR) *'),
                                  validator: (v) {
                                    final parsed = int.tryParse(v?.trim() ?? '');
                                    if (parsed == null || parsed < 0 || parsed > 1000000) {
                                      return 'Enter 0 - 1,000,000';
                                    }
                                    return null;
                                  },
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: TextFormField(
                                  controller: _quantityController,
                                  keyboardType: TextInputType.number,
                                  decoration: const InputDecoration(labelText: 'Quantity'),
                                  validator: (v) {
                                    final parsed = int.tryParse(v?.trim() ?? '');
                                    if (parsed == null || parsed < 1 || parsed > 500) {
                                      return '1 - 500';
                                    }
                                    return null;
                                  },
                                ),
                              ),
                            ],
                          ),
                          SwitchListTile(
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Price is negotiable'),
                            value: _negotiable,
                            onChanged: (v) => setState(() => _negotiable = v),
                          ),
                        ],
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: TextFormField(
                                controller: _publisherController,
                                decoration: const InputDecoration(labelText: 'Publisher'),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: TextFormField(
                                controller: _editionController,
                                decoration: const InputDecoration(labelText: 'Edition'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: TextFormField(
                                controller: _cityController,
                                decoration: const InputDecoration(labelText: 'City *'),
                                validator: (v) =>
                                    v == null || v.trim().length < 2 ? 'Required' : null,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: TextFormField(
                                controller: _stateController,
                                decoration: const InputDecoration(labelText: 'State *'),
                                validator: (v) =>
                                    v == null || v.trim().length < 2 ? 'Required' : null,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _languageController,
                          decoration: const InputDecoration(labelText: 'Language'),
                        ),
                        if (_listing!.listingType == 'EXCHANGE') ...[
                          const SizedBox(height: 12),
                          TextFormField(
                            controller: _wantedNotesController,
                            maxLines: 2,
                            decoration: const InputDecoration(labelText: 'Books Wanted in Exchange'),
                          ),
                        ],
                        const SizedBox(height: 12),
                        TextFormField(
                          key: const ValueKey('edit_listing_description'),
                          controller: _descController,
                          maxLines: 4,
                          decoration: const InputDecoration(
                            labelText: 'Description & Condition Notes *',
                          ),
                          validator: (v) => v == null || v.trim().length < 10
                              ? 'Enter at least 10 characters'
                              : null,
                        ),
                        const SizedBox(height: 8),
                        SwitchListTile(
                          contentPadding: EdgeInsets.zero,
                          title: const Text('Campus / Direct Pickup Available'),
                          value: _pickupAvailable,
                          onChanged: (v) => setState(() => _pickupAvailable = v),
                        ),
                        SwitchListTile(
                          contentPadding: EdgeInsets.zero,
                          title: const Text('Shipping Available'),
                          value: _shippingAvailable,
                          onChanged: (v) => setState(() => _shippingAvailable = v),
                        ),
                        const SizedBox(height: 16),
                        FilledButton(
                          key: const ValueKey('edit_listing_save_button'),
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
