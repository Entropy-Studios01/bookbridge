import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/image_upload_helper.dart';
import '../../core/widgets/bookbridge_illustrations.dart';
import '../../core/widgets/state_widgets.dart';
import '../auth/auth_provider.dart';

class StudentVerificationScreen extends ConsumerStatefulWidget {
  const StudentVerificationScreen({super.key});

  @override
  ConsumerState<StudentVerificationScreen> createState() => _StudentVerificationScreenState();
}

class _StudentVerificationScreenState extends ConsumerState<StudentVerificationScreen> {
  final _formKey = GlobalKey<FormState>();
  final _studentEmailController = TextEditingController();
  final _enrollmentController = TextEditingController();

  List<dynamic> _colleges = [];
  List<dynamic> _verifications = [];
  String? _selectedCollegeId;
  PickedImageData? _selectedDocument;

  bool _loading = true;
  bool _submitting = false;
  double _uploadProgress = 0;
  String? _error;
  String? _notice;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _studentEmailController.dispose();
    _enrollmentController.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      final results = await Future.wait([
        api.getColleges().catchError((_) => <dynamic>[]),
        authNotifier.runAuthorized((token) => api.getMyStudentVerifications(token)),
      ]);
      if (!mounted) return;
      setState(() {
        _colleges = results[0];
        _verifications = results[1];
      });
    } on ApiException catch (err) {
      if (err.statusCode == 401 && mounted) {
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

  String? get _latestStatus {
    if (_verifications.isEmpty) return null;
    return (_verifications.first as Map<String, dynamic>)['status']?.toString();
  }

  bool get _canSubmit {
    final status = _latestStatus;
    return status != 'PENDING' && status != 'APPROVED';
  }

  Future<void> _pickDocument() async {
    if (_submitting) return;
    final picked = await ImageUploadHelper.showSourcePicker(context);
    if (picked == null || !mounted) return;
    setState(() {
      _selectedDocument = picked;
      _error = null;
    });
  }

  Future<void> _submit() async {
    if (_submitting || !_canSubmit) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;

    final email = _studentEmailController.text.trim();
    final enrollment = _enrollmentController.text.trim();
    if (email.isEmpty && enrollment.isEmpty && _selectedDocument == null) {
      setState(() {
        _error = 'Provide at least one proof: college email, enrollment number, or student ID card image.';
      });
      return;
    }

    setState(() {
      _submitting = true;
      _uploadProgress = 0.05;
      _error = null;
      _notice = null;
    });

    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);

      await authNotifier.runAuthorized(
        (token) => api.submitStudentVerification(
          token,
          collegeId: _selectedCollegeId,
          studentEmail: email,
          enrollmentNumber: enrollment,
          fileBytes: _selectedDocument?.bytes,
          fileName: _selectedDocument?.filename,
          onProgress: (p) {
            if (mounted) setState(() => _uploadProgress = p);
          },
        ),
      );

      if (!mounted) return;
      _studentEmailController.clear();
      _enrollmentController.clear();
      setState(() {
        _selectedDocument = null;
        _selectedCollegeId = null;
        _notice = 'Verification submitted! Your ID is stored privately for moderator review.';
      });
      await _loadData();
    } on ApiException catch (err) {
      if (err.statusCode == 401 && mounted) {
        context.push('/auth');
        return;
      }
      if (mounted) setState(() => _error = err.message);
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) {
        setState(() {
          _submitting = false;
          _uploadProgress = 0;
        });
      }
    }
  }

  Future<void> _previewProtectedDocument(String documentUrl) async {
    try {
      final api = ref.read(apiClientProvider);
      final authNotifier = ref.read(authSessionProvider.notifier);
      final bytes = await authNotifier.runAuthorized(
        (token) => api.fetchProtectedBytes(token, documentUrl),
      );
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (ctx) => Dialog(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              AppBar(
                title: const Text('Uploaded Student ID'),
                automaticallyImplyLeading: false,
                actions: [
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.all(12),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 420),
                  child: Image.memory(Uint8List.fromList(bytes), fit: BoxFit.contain),
                ),
              ),
            ],
          ),
        ),
      );
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err.toString())));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final latestStatus = _latestStatus;

    return Scaffold(
      appBar: AppBar(title: const Text('Student ID Verification')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _loadData,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  if (_error != null) ...[
                    BookBridgeNoticeBanner(message: _error!, isError: true),
                    const SizedBox(height: 12),
                  ],
                  if (_notice != null) ...[
                    BookBridgeNoticeBanner(message: _notice!),
                    const SizedBox(height: 12),
                  ],
                  _StatusSummaryCard(status: latestStatus),
                  const SizedBox(height: 14),
                  if (_canSubmit)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Form(
                          key: _formKey,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Text(
                                latestStatus == 'REJECTED'
                                    ? 'Resubmit Verification Proof'
                                    : 'Submit Verification Proof',
                                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                              ),
                              const SizedBox(height: 6),
                              const Text(
                                'Your student ID image is uploaded over an authenticated endpoint and is never publicly accessible.',
                                style: TextStyle(fontSize: 12.5, color: BookBridgeColors.inkMuted),
                              ),
                              const SizedBox(height: 14),
                              if (_colleges.isNotEmpty) ...[
                                DropdownButtonFormField<String?>(
                                  initialValue: _selectedCollegeId,
                                  isExpanded: true,
                                  decoration: const InputDecoration(
                                    labelText: 'College / University (optional)',
                                  ),
                                  items: [
                                    const DropdownMenuItem<String?>(
                                      value: null,
                                      child: Text('Select campus'),
                                    ),
                                    ..._colleges.map((row) {
                                      final c = row as Map<String, dynamic>;
                                      return DropdownMenuItem<String?>(
                                        value: c['id']?.toString(),
                                        child: Text(c['name']?.toString() ?? 'Campus'),
                                      );
                                    }),
                                  ],
                                  onChanged: (v) => setState(() => _selectedCollegeId = v),
                                ),
                                const SizedBox(height: 12),
                              ],
                              TextFormField(
                                key: const ValueKey('verif_email_field'),
                                controller: _studentEmailController,
                                keyboardType: TextInputType.emailAddress,
                                decoration: const InputDecoration(
                                  labelText: 'College Email (.edu / .ac.in)',
                                ),
                                validator: (v) {
                                  final t = v?.trim() ?? '';
                                  if (t.isNotEmpty && (!t.contains('@') || !t.contains('.'))) {
                                    return 'Enter a valid email address';
                                  }
                                  return null;
                                },
                              ),
                              const SizedBox(height: 12),
                              TextFormField(
                                key: const ValueKey('verif_enrollment_field'),
                                controller: _enrollmentController,
                                decoration: const InputDecoration(
                                  labelText: 'Enrollment / Roll Number',
                                ),
                                validator: (v) {
                                  final t = v?.trim() ?? '';
                                  if (t.isNotEmpty && t.length < 2) {
                                    return 'Enter at least 2 characters';
                                  }
                                  return null;
                                },
                              ),
                              const SizedBox(height: 14),
                              const Text(
                                'Student ID Card Photo (JPEG/PNG/WebP, max 5 MB)',
                                style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                              ),
                              const SizedBox(height: 8),
                              if (_selectedDocument != null) ...[
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(12),
                                  child: Image.memory(
                                    _selectedDocument!.bytes,
                                    height: 180,
                                    width: double.infinity,
                                    fit: BoxFit.cover,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        '${_selectedDocument!.filename} (${(_selectedDocument!.bytes.length / 1024).toStringAsFixed(0)} KB)',
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: BookBridgeColors.inkMuted,
                                        ),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    TextButton(
                                      onPressed: _submitting
                                          ? null
                                          : () => setState(() => _selectedDocument = null),
                                      child: const Text('Remove'),
                                    ),
                                  ],
                                ),
                              ],
                              OutlinedButton.icon(
                                key: const ValueKey('pick_student_id_button'),
                                onPressed: _submitting ? null : _pickDocument,
                                icon: const Icon(Icons.badge_outlined),
                                label: Text(
                                  _selectedDocument == null
                                      ? 'Select ID Photo (Gallery / Camera)'
                                      : 'Replace ID Photo',
                                ),
                              ),
                              if (_submitting && _uploadProgress > 0) ...[
                                const SizedBox(height: 12),
                                LinearProgressIndicator(value: _uploadProgress),
                              ],
                              const SizedBox(height: 14),
                              FilledButton(
                                key: const ValueKey('submit_student_id_button'),
                                onPressed: _submitting ? null : _submit,
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(vertical: 14),
                                  child: Text(
                                    _submitting ? 'Uploading & Submitting...' : 'Submit Verification',
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  const SizedBox(height: 16),
                  const Text(
                    'Submission History',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 8),
                  if (_verifications.isEmpty)
                    const Card(
                      child: Padding(
                        padding: EdgeInsets.all(16),
                        child: Text(
                          'No student verification submitted yet.',
                          style: TextStyle(color: BookBridgeColors.inkMuted),
                        ),
                      ),
                    )
                  else
                    ..._verifications.map((raw) {
                      final item = raw as Map<String, dynamic>;
                      final status = item['status']?.toString() ?? 'PENDING';
                      final college = item['college'] as Map<String, dynamic>?;
                      final reviewNote = item['reviewNote']?.toString();
                      final docUrl = item['documentUrl']?.toString();
                      final hasDoc = item['hasDocument'] == true || (docUrl != null && docUrl.isNotEmpty);

                      return Card(
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      college?['name']?.toString() ??
                                          item['studentEmail']?.toString() ??
                                          item['enrollmentNumber']?.toString() ??
                                          'Student Verification',
                                      style: const TextStyle(fontWeight: FontWeight.w700),
                                    ),
                                  ),
                                  _VerificationBadge(status: status),
                                ],
                              ),
                              if (item['studentEmail'] != null)
                                Padding(
                                  padding: const EdgeInsets.only(top: 4),
                                  child: Text(
                                    'Email: ${item['studentEmail']}',
                                    style: const TextStyle(fontSize: 12.5),
                                  ),
                                ),
                              if (item['enrollmentNumber'] != null)
                                Padding(
                                  padding: const EdgeInsets.only(top: 2),
                                  child: Text(
                                    'Enrollment: ${item['enrollmentNumber']}',
                                    style: const TextStyle(fontSize: 12.5),
                                  ),
                                ),
                              if (reviewNote != null && reviewNote.isNotEmpty)
                                Padding(
                                  padding: const EdgeInsets.only(top: 6),
                                  child: Text(
                                    'Moderator note: $reviewNote',
                                    style: const TextStyle(
                                      fontSize: 12.5,
                                      color: BookBridgeColors.terracotta,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                              if (hasDoc && docUrl != null) ...[
                                const SizedBox(height: 8),
                                OutlinedButton.icon(
                                  onPressed: () => _previewProtectedDocument(docUrl),
                                  icon: const Icon(Icons.visibility_outlined, size: 16),
                                  label: const Text('View Uploaded ID'),
                                ),
                              ],
                            ],
                          ),
                        ),
                      );
                    }),
                ],
              ),
            ),
    );
  }
}

class _StatusSummaryCard extends StatelessWidget {
  const _StatusSummaryCard({required this.status});

  final String? status;

  @override
  Widget build(BuildContext context) {
    final (title, subtitle, icon, color) = switch (status) {
      'APPROVED' => (
          'Student Status Verified',
          'Your campus verification has been approved. Resubmission is not required.',
          Icons.verified_outlined,
          const Color(0xFF047857),
        ),
      'PENDING' => (
          'Verification Pending Review',
          'You already have a pending request under moderator review. Wait for review before resubmitting.',
          Icons.hourglass_top_rounded,
          BookBridgeColors.terracotta,
        ),
      'REJECTED' => (
          'Verification Rejected',
          'Your previous verification was rejected. Review the moderator note below and resubmit with clear proof.',
          Icons.error_outline,
          const Color(0xFFB91C1C),
        ),
      _ => (
          'Verify Your Student Identity',
          'Submit your college email, enrollment number, or student ID card image to build campus trust.',
          Icons.school_outlined,
          BookBridgeColors.forestTeal,
        ),
    };

    return BookBridgeFadeSlide(
      child: Card(
        color: status == null
            ? BookBridgeColors.paperSurface
            : Colors.white,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            children: [
              if (status == null) ...[
                const BookBridgeEmptyIllustration(
                  variant: BookBridgeEmptyVariant.verification,
                  size: 88,
                ),
                const SizedBox(height: 8),
              ],
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(icon, color: color, size: 28),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(title, style: TextStyle(fontWeight: FontWeight.w700, color: color)),
                        const SizedBox(height: 4),
                        Text(
                          subtitle,
                          style: const TextStyle(fontSize: 12.5, color: BookBridgeColors.inkMuted),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _VerificationBadge extends StatelessWidget {
  const _VerificationBadge({required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = switch (status) {
      'APPROVED' => (const Color(0xFFD1FAE5), const Color(0xFF065F46)),
      'REJECTED' => (const Color(0xFFFEE2E2), const Color(0xFF991B1B)),
      _ => (BookBridgeColors.terracottaLight, BookBridgeColors.terracotta),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
      child: Text(
        status,
        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: fg),
      ),
    );
  }
}
