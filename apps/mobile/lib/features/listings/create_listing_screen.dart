import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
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
  final _priceController = TextEditingController();
  final _cityController = TextEditingController();
  final _stateController = TextEditingController();
  final _descController = TextEditingController();
  bool _submitting = false;
  String? _error;

  @override
  void dispose() {
    _titleController.dispose();
    _authorController.dispose();
    _subjectController.dispose();
    _priceController.dispose();
    _cityController.dispose();
    _stateController.dispose();
    _descController.dispose();
    super.dispose();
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
        'condition': _condition,
        'description': _descController.text.trim(),
        'city': _cityController.text.trim(),
        'state': _stateController.text.trim(),
        if (_listingType == 'SALE') 'priceInr': int.parse(_priceController.text.trim()),
      };
      final created = await ref.read(apiClientProvider).createListing(auth.accessToken!, payload);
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
            TextFormField(
              controller: _titleController,
              decoration: const InputDecoration(labelText: 'Book Title *'),
              validator: (v) => v == null || v.trim().length < 2 ? 'Enter book title' : null,
            ),
            const SizedBox(height: 12),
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
