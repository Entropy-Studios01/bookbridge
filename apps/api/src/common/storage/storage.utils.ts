import { BadRequestException } from '@nestjs/common';

const ALLOWED_IMAGE_SIGNATURES: Array<{
  mimeType: string;
  extension: string;
  matches: (buf: Buffer) => boolean;
}> = [
  {
    mimeType: 'image/jpeg',
    extension: '.jpg',
    matches: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  {
    mimeType: 'image/png',
    extension: '.png',
    matches: (buf) =>
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a,
  },
  {
    mimeType: 'image/webp',
    extension: '.webp',
    matches: (buf) =>
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

export function validateAndDetectImage(
  buffer: Buffer,
  maxBytes: number,
  folder: string,
): { mimeType: string; extension: string; safeFolder: string } {
  if (!buffer || buffer.length === 0) {
    throw new BadRequestException('Uploaded image file is empty');
  }

  if (buffer.length > maxBytes) {
    throw new BadRequestException(`Image exceeds maximum allowed size of ${maxBytes} bytes`);
  }

  const detected = ALLOWED_IMAGE_SIGNATURES.find((sig) => sig.matches(buffer));
  if (!detected) {
    throw new BadRequestException(
      'Unsupported image format. Only JPEG, PNG, and WebP are allowed.',
    );
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeFolder) {
    throw new BadRequestException('Invalid storage folder');
  }

  return {
    mimeType: detected.mimeType,
    extension: detected.extension,
    safeFolder,
  };
}
