import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/widgets/state_widgets.dart';
import 'auth_provider.dart';

class AuthScreen extends ConsumerStatefulWidget {
  const AuthScreen({super.key});

  @override
  ConsumerState<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends ConsumerState<AuthScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _isRegister = false;
  bool _obscurePassword = true;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;

    final notifier = ref.read(authSessionProvider.notifier);
    final ok = _isRegister
        ? await notifier.register(
            name: _nameController.text.trim(),
            email: _emailController.text.trim(),
            password: _passwordController.text,
          )
        : await notifier.login(
            _emailController.text.trim(),
            _passwordController.text,
          );

    if (ok && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(_isRegister ? 'Account created!' : 'Signed in successfully!')),
      );
      context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authSessionProvider);
    return Scaffold(
      appBar: AppBar(
        title: Text(_isRegister ? 'Create BOOKBRIDGE Account' : 'Sign In to BOOKBRIDGE'),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SegmentedButton<bool>(
                  segments: const [
                    ButtonSegment(value: false, label: Text('Sign In')),
                    ButtonSegment(value: true, label: Text('Register')),
                  ],
                  selected: {_isRegister},
                  onSelectionChanged: (val) => setState(() {
                    _isRegister = val.first;
                    _formKey.currentState?.reset();
                  }),
                ),
                const SizedBox(height: 18),
                if (authState.error != null) ...[
                  BookBridgeNoticeBanner(message: authState.error!, isError: true),
                  const SizedBox(height: 14),
                ],
                if (_isRegister) ...[
                  TextFormField(
                    key: const ValueKey('auth_name_field'),
                    controller: _nameController,
                    decoration: const InputDecoration(
                      labelText: 'Full Name',
                      prefixIcon: Icon(Icons.person_outline),
                    ),
                    validator: (v) =>
                        _isRegister && (v == null || v.trim().length < 2) ? 'Enter your name' : null,
                  ),
                  const SizedBox(height: 14),
                ],
                TextFormField(
                  key: const ValueKey('auth_email_field'),
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(
                    labelText: 'Email',
                    prefixIcon: Icon(Icons.email_outlined),
                  ),
                  validator: (value) =>
                      value == null || !value.contains('@') ? 'Enter a valid email address' : null,
                ),
                const SizedBox(height: 14),
                TextFormField(
                  key: const ValueKey('auth_password_field'),
                  controller: _passwordController,
                  obscureText: _obscurePassword,
                  decoration: InputDecoration(
                    labelText: 'Password',
                    prefixIcon: const Icon(Icons.lock_outline),
                    suffixIcon: IconButton(
                      icon: Icon(_obscurePassword ? Icons.visibility : Icons.visibility_off),
                      onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                    ),
                  ),
                  validator: (value) => value == null || value.length < 8
                      ? 'Password must be at least 8 characters'
                      : null,
                ),
                if (!_isRegister) ...[
                  const SizedBox(height: 6),
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton(
                      key: const ValueKey('forgot_password_link'),
                      onPressed: () {
                        final email = _emailController.text.trim();
                        final uri = email.isNotEmpty
                            ? Uri(path: '/forgot-password', queryParameters: {'email': email})
                            : Uri(path: '/forgot-password');
                        context.push(uri.toString());
                      },
                      child: const Text('Forgot Password?'),
                    ),
                  ),
                ],
                const SizedBox(height: 14),
                FilledButton(
                  onPressed: authState.isLoading ? null : _submit,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    child: Text(
                      authState.isLoading
                          ? 'Please wait...'
                          : _isRegister
                              ? 'Create Free Account'
                              : 'Sign In',
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
