import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/image_upload_helper.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';

class CreateListingScreen extends ConsumerStatefulWidget {
  const CreateListingScreen({super.key});

  @override
  ConsumerState<CreateListingScreen> createState() => _CreateListingScreenState();
}

class _CreateListingScreenState extends ConsumerState<CreateListingScreen> {
  final _formKey = GlobalKey<FormState>();
  String _listingType = 'SALE';
  String _condition = 'VERY_GOOD';
  final _titleController = TextEditingController();
  final _authorController = TextEditingController();
  final _subjectController = TextEditingController();
  final _isbnController = TextEditingController();
  final _priceController = TextEditingController();
  final _cityController = TextEditingController();
  final _stateController = TextEditingController();
  final _descController = TextEditingController();
  bool _submitting = false;
  bool _lookingUpIsbn = false;
  bool _suggesting = false;
  Map<String, dynamic>? _suggestion;
  final List<PickedImageData> _selectedPhotos = [];
  String? _error;
  String? _notice;

  @override
  void dispose() {
    _titleController.dispose();
    _authorController.dispose();
    _subjectController.dispose();
    _isbnController.dispose();
    _priceController.dispose();
    _cityController.dispose();
    _stateController.dispose();
    _descController.dispose();
    super.dispose();
  }

  Future<void> _lookupIsbn() async {
    final isbn = _isbnController.text.trim();
    if (isbn.isEmpty || _lookingUpIsbn) return;
    setState(() {
      _lookingUpIsbn = true;
      _error = null;
      _notice = null;
    });
    try {
      final res = await ref.read(apiClientProvider).lookupBookByIsbn(isbn);
      final source = res['source']?.toString() ?? 'NOT_FOUND';
      if (source == 'NOT_FOUND') {
        if (mounted) {
          setState(() => _notice = 'ISBN checksum valid, but no public match found.');
        }
        return;
      }
      if (res['title'] != null && _titleController.text.trim().isEmpty) {
        _titleController.text = res['title'].toString();
      }
      if (res['author'] != null && _authorController.text.trim().isEmpty) {
        _authorController.text = res['author'].toString();
      }
      if (res['subject'] != null && _subjectController.text.trim().isEmpty) {
        _subjectController.text = res['subject'].toString();
      }
      if (mounted) {
        setState(() => _notice = 'Pre-filled details from $source.');
      }
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _lookingUpIsbn = false);
    }
  }

  Future<void> _suggestMetadata() async {
    final auth = ref.read(authSessionProvider);
    if (!auth.isAuthenticated) {
      context.push('/auth');
      return;
    }
    if (_titleController.text.trim().length < 2) {
      setState(() => _error = 'Enter at least 2 characters in Book Title first.');
      return;
    }
    setState(() {
      _suggesting = true;
      _error = null;
    });
    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      final res = await authNotifier.runAuthorized(
        (token) => api.suggestListingMetadata(
          token,
          title: _titleController.text.trim(),
          author: _authorController.text.trim(),
          condition: _condition,
          isbn: _isbnController.text.trim(),
        ),
      );
      if (res['suggestedSubject'] != null && _subjectController.text.trim().isEmpty) {
        _subjectController.text = res['suggestedSubject'].toString();
      }
      final priceRange = res['suggestedPriceRangeInr'] as Map<String, dynamic>?;
      if (_listingType == 'SALE' &&
          _priceController.text.trim().isEmpty &&
          priceRange != null &&
          priceRange['median'] != null) {
        _priceController.text = '${priceRange['median']}';
      }
      if (mounted) setState(() => _suggestion = res);
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _suggesting = false);
    }
  }

  Future<void> _submit() async {
    final auth = ref.read(authSessionProvider);
    if (!auth.isAuthenticated) {
      context.push('/auth');
      return;
    }
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() {
      _submitting = true;
      _error = null;
    });

    try {
      final payload = <String, dynamic>{
        'listingType': _listingType,
        'title': _titleController.text.trim(),
        'author': _authorController.text.trim(),
        'subject': _subjectController.text.trim(),
        if (_isbnController.text.trim().isNotEmpty) 'isbn': _isbnController.text.trim(),
        'condition': _condition,
        'description': _descController.text.trim(),
        'city': _cityController.text.trim(),
        'state': _stateController.text.trim(),
        if (_listingType == 'SALE') 'priceInr': int.parse(_priceController.text.trim()),
      };
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      final created = await authNotifier.runAuthorized(
        (token) => api.createListing(token, payload),
      );
      for (final photo in _selectedPhotos) {
        try {
          await authNotifier.runAuthorized(
            (token) => api.uploadListingImage(
              token,
              created.id,
              bytes: photo.bytes,
              filename: photo.filename,
            ),
          );
        } catch (_) {
          // Photo upload can be retried from Edit Listing if one fails.
        }
      }
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Book listing published!')),
        );
        context.push('/listings/${created.id}');
      }
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authSessionProvider);
    final priceRange = _suggestion?['suggestedPriceRangeInr'] as Map<String, dynamic>?;
    final checklist = (_suggestion?['conditionChecklist'] as List<dynamic>?) ?? const [];

    return Scaffold(
      appBar: AppBar(title: const Text('List a Book', style: TextStyle(fontWeight: FontWeight.w700))),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (!auth.isAuthenticated) ...[
              const BookBridgeNoticeBanner(
                message: 'Sign in first to publish listings on BOOKBRIDGE.',
              ),
              const SizedBox(height: 12),
            ],
            if (_error != null) ...[
              BookBridgeNoticeBanner(message: _error!, isError: true),
              const SizedBox(height: 12),
            ],
            if (_notice != null) ...[
              BookBridgeNoticeBanner(message: _notice!),
              const SizedBox(height: 12),
            ],
            SegmentedButton<String>(
              segments: const [
                ButtonSegment(value: 'SALE', label: Text('Sell')),
                ButtonSegment(value: 'DONATION', label: Text('Donate')),
                ButtonSegment(value: 'EXCHANGE', label: Text('Exchange')),
              ],
              selected: {_listingType},
              onSelectionChanged: (val) => setState(() => _listingType = val.first),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: TextFormField(
                    controller: _isbnController,
                    decoration: const InputDecoration(labelText: 'ISBN-10 / ISBN-13 (opt.)'),
                  ),
                ),
                const SizedBox(width: 8),
                OutlinedButton(
                  onPressed: _lookingUpIsbn ? null : _lookupIsbn,
                  child: Text(_lookingUpIsbn ? '...' : 'Lookup'),
                ),
              ],
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _titleController,
              decoration: const InputDecoration(labelText: 'Book Title *'),
              validator: (v) => v == null || v.trim().length < 2 ? 'Enter book title' : null,
            ),
            const SizedBox(height: 6),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton.icon(
                onPressed: _suggesting ? null : _suggestMetadata,
                icon: const Icon(Icons.auto_awesome, size: 16),
                label: Text(_suggesting ? 'Analyzing...' : 'Smart Fill Subject & Price'),
              ),
            ),
            const SizedBox(height: 6),
            TextFormField(
              controller: _authorController,
              decoration: const InputDecoration(labelText: 'Author *'),
              validator: (v) => v == null || v.trim().isEmpty ? 'Enter author name' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _subjectController,
              decoration: const InputDecoration(labelText: 'Subject / Category *'),
              validator: (v) => v == null || v.trim().length < 2 ? 'Enter subject' : null,
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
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
            if (_suggestion != null) ...[
              const SizedBox(height: 10),
              Card(
                color: BookBridgeColors.forestTealLight,
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Listing Assistant',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: BookBridgeColors.forestTeal,
                        ),
                      ),
                      const SizedBox(height: 4),
                      if (priceRange != null)
                        Text(
                          'Market range (${priceRange['sampleSize']} comparable): ₹${priceRange['min']} - ₹${priceRange['max']} (median ₹${priceRange['median']})',
                          style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
                        )
                      else
                        const Text(
                          'No comparable priced listings found yet.',
                          style: TextStyle(fontSize: 12.5),
                        ),
                      for (final tip in checklist)
                        Padding(
                          padding: const EdgeInsets.only(top: 3),
                          child: Text('• $tip', style: const TextStyle(fontSize: 12)),
                        ),
                    ],
                  ),
                ),
              ),
            ],
            if (_listingType == 'SALE') ...[
              const SizedBox(height: 12),
              TextFormField(
                controller: _priceController,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Price (₹ INR) *'),
                validator: (v) =>
                    int.tryParse(v ?? '') == null ? 'Enter valid price in INR' : null,
              ),
            ],
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextFormField(
                    controller: _cityController,
                    decoration: const InputDecoration(labelText: 'City *'),
                    validator: (v) => v == null || v.trim().length < 2 ? 'Required' : null,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: TextFormField(
                    controller: _stateController,
                    decoration: const InputDecoration(labelText: 'State *'),
                    validator: (v) => v == null || v.trim().length < 2 ? 'Required' : null,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _descController,
              maxLines: 3,
              decoration: const InputDecoration(labelText: 'Description & Condition Notes *'),
              validator: (v) =>
                  v == null || v.trim().length < 10 ? 'Enter at least 10 characters' : null,
            ),
            const SizedBox(height: 14),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Book Photos (${_selectedPhotos.length}/6)',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        TextButton.icon(
                          onPressed: _submitting || _selectedPhotos.length >= 6
                              ? null
                              : () async {
                                  final picked = await ImageUploadHelper.showSourcePicker(context);
                                  if (picked != null && mounted) {
                                    setState(() => _selectedPhotos.add(picked));
                                  }
                                },
                          icon: const Icon(Icons.add_a_photo_outlined, size: 16),
                          label: const Text('Add Photo'),
                        ),
                      ],
                    ),
                    if (_selectedPhotos.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      SizedBox(
                        height: 92,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: _selectedPhotos.length,
                          separatorBuilder: (_, _) => const SizedBox(width: 8),
                          itemBuilder: (_, idx) => Stack(
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: Image.memory(
                                  _selectedPhotos[idx].bytes,
                                  width: 76,
                                  height: 92,
                                  fit: BoxFit.cover,
                                ),
                              ),
                              Positioned(
                                top: 2,
                                right: 2,
                                child: InkWell(
                                  onTap: _submitting
                                      ? null
                                      : () => setState(() => _selectedPhotos.removeAt(idx)),
                                  child: const CircleAvatar(
                                    radius: 11,
                                    backgroundColor: Colors.black54,
                                    child: Icon(Icons.close, size: 12, color: Colors.white),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 18),
            FilledButton(
              onPressed: _submitting ? null : _submit,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 14),
                child: Text(_submitting ? 'Publishing...' : 'Publish Listing'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
