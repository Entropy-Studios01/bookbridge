import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { StorageAdapter, StoredFileResult } from './storage.adapter';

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

@Injectable()
export class LocalStorageAdapter implements StorageAdapter {
  private readonly baseDir: string;
  private readonly maxBytes: number;

  constructor(private readonly configService: ConfigService) {
    const uploadDir = this.configService.get<string>('LOCAL_UPLOAD_DIR', './uploads');
    this.baseDir = path.resolve(uploadDir);
    this.maxBytes = this.configService.get<number>('MAX_IMAGE_SIZE_BYTES', 5 * 1024 * 1024);
  }

  async saveImage(params: {
    buffer: Buffer;
    originalName: string;
    mimeType: string;
    folder: string;
  }): Promise<StoredFileResult> {
    if (!params.buffer || params.buffer.length === 0) {
      throw new BadRequestException('Uploaded image file is empty');
    }

    if (params.buffer.length > this.maxBytes) {
      throw new BadRequestException(`Image exceeds maximum allowed size of ${this.maxBytes} bytes`);
    }

    const detected = ALLOWED_IMAGE_SIGNATURES.find((sig) => sig.matches(params.buffer));
    if (!detected) {
      throw new BadRequestException(
        'Unsupported image format. Only JPEG, PNG, and WebP are allowed.',
      );
    }

    const safeFolder = params.folder.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeFolder) {
      throw new BadRequestException('Invalid storage folder');
    }

    const fileName = `${randomUUID()}${detected.extension}`;
    const storageKey = `${safeFolder}/${fileName}`;
    const targetDir = path.resolve(this.baseDir, safeFolder);
    const targetPath = path.resolve(this.baseDir, storageKey);

    if (!targetPath.startsWith(this.baseDir + path.sep)) {
      throw new BadRequestException('Invalid storage path');
    }

    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(targetPath, params.buffer);

    return {
      storageKey,
      publicUrl: `/uploads/${storageKey}`,
      mimeType: detected.mimeType,
      sizeBytes: params.buffer.length,
    };
  }

  async deleteFile(storageKey: string): Promise<void> {
    const normalized = storageKey.replace(/^\/+/, '');
    const targetPath = path.resolve(this.baseDir, normalized);

    if (!targetPath.startsWith(this.baseDir + path.sep)) {
      return;
    }

    await fs.unlink(targetPath).catch(() => undefined);
  }
}
