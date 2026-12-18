import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/state_widgets.dart';
import 'auth_provider.dart';

enum _ResetStep { requestEmail, verifyOtp, setNewPassword, completed }

class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key, this.initialEmail});

  final String? initialEmail;

  @override
  ConsumerState<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _emailFormKey = GlobalKey<FormState>();
  final _otpFormKey = GlobalKey<FormState>();
  final _passwordFormKey = GlobalKey<FormState>();

  late final TextEditingController _emailController;
  final _codeController = TextEditingController();
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  _ResetStep _step = _ResetStep.requestEmail;
  bool _submitting = false;
  bool _obscureNew = true;
  bool _obscureConfirm = true;
  String? _error;
  String? _notice;
  int _resendSeconds = 0;
  Timer? _cooldownTimer;

  @override
  void initState() {
    super.initState();
    _emailController = TextEditingController(text: widget.initialEmail ?? '');
  }

  @override
  void dispose() {
    _cooldownTimer?.cancel();
    _emailController.dispose();
    _codeController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  void _startCooldown([int seconds = 60]) {
    _cooldownTimer?.cancel();
    setState(() => _resendSeconds = seconds);
    _cooldownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_resendSeconds <= 1) {
        timer.cancel();
        setState(() => _resendSeconds = 0);
      } else {
        setState(() => _resendSeconds--);
      }
    });
  }

  Future<void> _requestResetCode({bool isResend = false}) async {
    if (_submitting) return;
    if (!isResend && !(_emailFormKey.currentState?.validate() ?? false)) return;

    setState(() {
      _submitting = true;
      _error = null;
      _notice = null;
    });

    try {
      final res = await ref.read(apiClientProvider).forgotPassword(_emailController.text.trim());
      if (!mounted) return;
      _startCooldown(60);
      setState(() {
        _step = _ResetStep.verifyOtp;
        _notice = res['message']?.toString() ??
            'If an account exists for that email, a 6-digit reset code has been prepared.';
      });
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<void> _verifyOtpCode() async {
    if (_submitting) return;
    if (!(_otpFormKey.currentState?.validate() ?? false)) return;

    setState(() {
      _submitting = true;
      _error = null;
      _notice = null;
    });

    try {
      final res = await ref.read(apiClientProvider).verifyResetCode(
            email: _emailController.text.trim(),
            code: _codeController.text.trim(),
          );
      if (!mounted) return;
      setState(() {
        _step = _ResetStep.setNewPassword;
        _notice = res['message']?.toString() ?? 'Code verified. Set your new password.';
      });
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<void> _submitNewPassword() async {
    if (_submitting) return;
    if (!(_passwordFormKey.currentState?.validate() ?? false)) return;

    setState(() {
      _submitting = true;
      _error = null;
      _notice = null;
    });

    try {
      final res = await ref.read(apiClientProvider).resetPassword(
            email: _emailController.text.trim(),
            code: _codeController.text.trim(),
            newPassword: _newPasswordController.text,
          );
      if (!mounted) return;
      _cooldownTimer?.cancel();
      setState(() {
        _step = _ResetStep.completed;
        _notice = res['message']?.toString() ?? 'Password updated successfully.';
      });
    } catch (err) {
      if (mounted) setState(() => _error = err.toString());
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  String? _validatePassword(String? value) {
    if (value == null || value.length < 8) {
      return 'Password must be at least 8 characters';
    }
    if (value.length > 72) {
      return 'Password cannot exceed 72 characters';
    }
    final hasLetter = RegExp(r'[A-Za-z]').hasMatch(value);
    final hasNumber = RegExp(r'\d').hasMatch(value);
    if (!hasLetter || !hasNumber) {
      return 'Include at least one letter and one number';
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Reset Password')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _StepHeader(step: _step),
              const SizedBox(height: 16),
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 240),
                switchInCurve: Curves.easeOutCubic,
                child: Column(
                  key: ValueKey(_step),
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
              if (_error != null) ...[
                BookBridgeNoticeBanner(message: _error!, isError: true),
                const SizedBox(height: 12),
              ],
              if (_notice != null) ...[
                BookBridgeNoticeBanner(message: _notice!),
                const SizedBox(height: 12),
              ],
              if (_step == _ResetStep.requestEmail)
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Form(
                      key: _emailFormKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text(
                            'Forgot your password?',
                            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Enter your registered email address. If an account exists, a 6-digit password reset code will be issued (requires backend SMTP config for live email delivery; SMS OTP is disabled).',
                            style: TextStyle(fontSize: 13, color: BookBridgeColors.inkMuted),
                          ),
                          const SizedBox(height: 16),
                          TextFormField(
                            key: const ValueKey('forgot_email_field'),
                            controller: _emailController,
                            keyboardType: TextInputType.emailAddress,
                            decoration: const InputDecoration(
                              labelText: 'Registered Email',
                              prefixIcon: Icon(Icons.email_outlined),
                            ),
                            validator: (v) {
                              if (v == null || v.trim().isEmpty || !v.contains('@')) {
                                return 'Enter a valid email address';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 16),
                          FilledButton(
                            key: const ValueKey('forgot_send_button'),
                            onPressed: _submitting ? null : () => _requestResetCode(),
                            child: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              child: Text(_submitting ? 'Sending...' : 'Send 6-Digit Reset Code'),
                            ),
                          ),
                          const SizedBox(height: 8),
                          TextButton(
                            onPressed: () {
                              if (_emailController.text.trim().contains('@')) {
                                setState(() {
                                  _error = null;
                                  _step = _ResetStep.verifyOtp;
                                });
                              } else {
                                setState(() => _error = 'Enter your registered email first.');
                              }
                            },
                            child: const Text('Already have a 6-digit code? Enter it'),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              if (_step == _ResetStep.verifyOtp)
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Form(
                      key: _otpFormKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text(
                            'Verify Reset Code',
                            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Enter the 6-digit code issued for ${_emailController.text.trim()}. Codes expire in 15 minutes and lock after 5 invalid attempts.',
                            style: const TextStyle(fontSize: 13, color: BookBridgeColors.inkMuted),
                          ),
                          const SizedBox(height: 16),
                          TextFormField(
                            key: const ValueKey('reset_otp_field'),
                            controller: _codeController,
                            keyboardType: TextInputType.number,
                            maxLength: 6,
                            decoration: const InputDecoration(
                              labelText: '6-Digit Reset Code',
                              prefixIcon: Icon(Icons.pin_outlined),
                              counterText: '',
                            ),
                            validator: (v) {
                              if (v == null || !RegExp(r'^\d{6}$').hasMatch(v.trim())) {
                                return 'Enter the 6-digit numeric code';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 16),
                          FilledButton(
                            key: const ValueKey('verify_otp_button'),
                            onPressed: _submitting ? null : _verifyOtpCode,
                            child: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              child: Text(_submitting ? 'Verifying...' : 'Verify Code'),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              TextButton(
                                onPressed: _submitting
                                    ? null
                                    : () => setState(() {
                                          _error = null;
                                          _step = _ResetStep.requestEmail;
                                        }),
                                child: const Text('Change Email'),
                              ),
                              TextButton(
                                onPressed: (_submitting || _resendSeconds > 0)
                                    ? null
                                    : () => _requestResetCode(isResend: true),
                                child: Text(
                                  _resendSeconds > 0
                                      ? 'Resend in ${_resendSeconds}s'
                                      : 'Resend Code',
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              if (_step == _ResetStep.setNewPassword)
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Form(
                      key: _passwordFormKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text(
                            'Create New Password',
                            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Use at least 8 characters with both letters and numbers. All previous sessions will be signed out.',
                            style: TextStyle(fontSize: 13, color: BookBridgeColors.inkMuted),
                          ),
                          const SizedBox(height: 16),
                          TextFormField(
                            key: const ValueKey('new_password_field'),
                            controller: _newPasswordController,
                            obscureText: _obscureNew,
                            decoration: InputDecoration(
                              labelText: 'New Password',
                              prefixIcon: const Icon(Icons.lock_outline),
                              suffixIcon: IconButton(
                                icon: Icon(_obscureNew ? Icons.visibility : Icons.visibility_off),
                                onPressed: () => setState(() => _obscureNew = !_obscureNew),
                              ),
                            ),
                            validator: _validatePassword,
                          ),
                          const SizedBox(height: 12),
                          TextFormField(
                            key: const ValueKey('confirm_password_field'),
                            controller: _confirmPasswordController,
                            obscureText: _obscureConfirm,
                            decoration: InputDecoration(
                              labelText: 'Confirm New Password',
                              prefixIcon: const Icon(Icons.lock_reset_outlined),
                              suffixIcon: IconButton(
                                icon: Icon(
                                  _obscureConfirm ? Icons.visibility : Icons.visibility_off,
                                ),
                                onPressed: () => setState(() => _obscureConfirm = !_obscureConfirm),
                              ),
                            ),
                            validator: (v) {
                              if (v == null || v.isEmpty) {
                                return 'Confirm your new password';
                              }
                              if (v != _newPasswordController.text) {
                                return 'Passwords do not match';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 16),
                          FilledButton(
                            key: const ValueKey('submit_reset_button'),
                            onPressed: _submitting ? null : _submitNewPassword,
                            child: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              child: Text(_submitting ? 'Updating Password...' : 'Update Password'),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              if (_step == _ResetStep.completed)
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Icon(
                          Icons.check_circle_outline,
                          size: 48,
                          color: BookBridgeColors.forestTeal,
                        ),
                        const SizedBox(height: 12),
                        const Text(
                          'Password Reset Complete',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Your password has been updated on the server. Sign in using your new credentials.',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 13, color: BookBridgeColors.inkMuted),
                        ),
                        const SizedBox(height: 18),
                        FilledButton(
                          onPressed: () => context.pop(),
                          child: const Padding(
                            padding: EdgeInsets.symmetric(vertical: 14),
                            child: Text('Back to Sign In'),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StepHeader extends StatelessWidget {
  const _StepHeader({required this.step});

  final _ResetStep step;

  @override
  Widget build(BuildContext context) {
    final activeIdx = switch (step) {
      _ResetStep.requestEmail => 0,
      _ResetStep.verifyOtp => 1,
      _ResetStep.setNewPassword => 2,
      _ResetStep.completed => 3,
    };
    const labels = ['Email', 'Verify Code', 'New Password'];

    return Row(
      children: List.generate(labels.length, (i) {
        final done = activeIdx > i;
        final current = activeIdx == i;
        return Expanded(
          child: Container(
            margin: EdgeInsets.only(right: i < labels.length - 1 ? 8 : 0),
            padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 10),
            decoration: BoxDecoration(
              color: done || current
                  ? BookBridgeColors.forestTealLight
                  : BookBridgeColors.paperSurface,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(
                color: current ? BookBridgeColors.forestTeal : BookBridgeColors.paperBorder,
              ),
            ),
            child: Text(
              '${i + 1}. ${labels[i]}',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 12,
                fontWeight: current || done ? FontWeight.w700 : FontWeight.w500,
                color: current || done ? BookBridgeColors.forestTeal : BookBridgeColors.inkMuted,
              ),
            ),
          ),
        );
      }),
    );
  }
}
