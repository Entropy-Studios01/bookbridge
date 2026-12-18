import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

class PickedImageData {
  const PickedImageData({
    required this.bytes,
    required this.filename,
    required this.mimeType,
  });

  final Uint8List bytes;
  final String filename;
  final String mimeType;
}

class ImageUploadHelper {
  static const int maxImageBytes = 5 * 1024 * 1024;
  static final ImagePicker _picker = ImagePicker();

  /// Validates JPEG, PNG, and WebP magic bytes and enforces the 5 MB backend limit.
  static String? validateImageBytes(Uint8List bytes, String filename) {
    if (bytes.isEmpty) {
      return 'Selected image file is empty.';
    }
    if (bytes.length > maxImageBytes) {
      final mb = (bytes.length / (1024 * 1024)).toStringAsFixed(1);
      return 'Image is $mb MB. Maximum allowed size is 5 MB.';
    }
    final mime = detectMimeType(bytes, filename);
    if (mime == null) {
      return 'Unsupported file format. Please choose a JPEG, PNG, or WebP image.';
    }
    return null;
  }

  static String? detectMimeType(Uint8List bytes, String filename) {
    if (bytes.length >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF) {
      return 'image/jpeg';
    }
    if (bytes.length >= 8 &&
        bytes[0] == 0x89 &&
        bytes[1] == 0x50 &&
        bytes[2] == 0x4E &&
        bytes[3] == 0x47 &&
        bytes[4] == 0x0D &&
        bytes[5] == 0x0A &&
        bytes[6] == 0x1A &&
        bytes[7] == 0x0A) {
      return 'image/png';
    }
    if (bytes.length >= 12 &&
        bytes[0] == 0x52 &&
        bytes[1] == 0x49 &&
        bytes[2] == 0x46 &&
        bytes[3] == 0x46 &&
        bytes[8] == 0x57 &&
        bytes[9] == 0x45 &&
        bytes[10] == 0x42 &&
        bytes[11] == 0x50) {
      return 'image/webp';
    }
    return null;
  }

  static Future<PickedImageData?> pickImage(
    BuildContext context, {
    required ImageSource source,
  }) async {
    try {
      final picked = await _picker.pickImage(
        source: source,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 85,
      );
      if (picked == null) return null;

      final bytes = await picked.readAsBytes();
      final error = validateImageBytes(bytes, picked.name);
      if (error != null) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error)));
        }
        return null;
      }

      final mime = detectMimeType(bytes, picked.name) ?? 'image/jpeg';
      final safeName = picked.name.trim().isEmpty ? 'upload.jpg' : picked.name.trim();
      return PickedImageData(bytes: bytes, filename: safeName, mimeType: mime);
    } catch (err) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              source == ImageSource.camera
                  ? 'Camera unavailable or permission denied. Try selecting from gallery.'
                  : 'Unable to read selected image: $err',
            ),
          ),
        );
      }
      return null;
    }
  }

  static Future<PickedImageData?> showSourcePicker(BuildContext context) async {
    final source = await showModalBottomSheet<ImageSource>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.photo_library_outlined),
              title: const Text('Choose from Gallery'),
              onTap: () => Navigator.pop(ctx, ImageSource.gallery),
            ),
            ListTile(
              leading: const Icon(Icons.camera_alt_outlined),
              title: const Text('Capture with Camera'),
              onTap: () => Navigator.pop(ctx, ImageSource.camera),
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
    if (source == null || !context.mounted) return null;
    return pickImage(context, source: source);
  }
}
