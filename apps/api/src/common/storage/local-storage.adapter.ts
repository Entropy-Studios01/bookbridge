import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { StorageAdapter, StoredFileResult } from './storage.adapter';
import { validateAndDetectImage } from './storage.utils';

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
    const { mimeType, extension, safeFolder } = validateAndDetectImage(
      params.buffer,
      this.maxBytes,
      params.folder,
    );

    const fileName = `${randomUUID()}${extension}`;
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
      mimeType,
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
