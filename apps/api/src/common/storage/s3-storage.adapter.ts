import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { StorageAdapter, StoredFileResult } from './storage.adapter';
import { validateAndDetectImage } from './storage.utils';

@Injectable()
export class S3StorageAdapter implements StorageAdapter {
  private readonly maxBytes: number;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;
  private readonly client: S3Client | null;

  constructor(private readonly configService: ConfigService) {
    this.maxBytes = this.configService.get<number>('MAX_IMAGE_SIZE_BYTES', 5 * 1024 * 1024);
    this.bucket = this.configService.get<string>('S3_BUCKET', 'bookbridge');
    const endpoint = this.configService.get<string>('S3_ENDPOINT', '');
    const region = this.configService.get<string>('S3_REGION', 'us-east-1');
    const accessKeyId = this.configService.get<string>('S3_ACCESS_KEY_ID', '');
    const secretAccessKey = this.configService.get<string>('S3_SECRET_ACCESS_KEY', '');
    this.publicBaseUrl = this.configService.get<string>('S3_PUBLIC_BASE_URL', endpoint);

    if (endpoint && accessKeyId && secretAccessKey) {
      this.client = new S3Client({
        region,
        endpoint,
        forcePathStyle: true,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
    } else {
      this.client = null;
    }
  }

  async saveImage(params: {
    buffer: Buffer;
    originalName: string;
    mimeType: string;
    folder: string;
  }): Promise<StoredFileResult> {
    if (!this.client) {
      throw new ServiceUnavailableException('S3/MinIO storage credentials are not configured');
    }

    const { mimeType, extension, safeFolder } = validateAndDetectImage(
      params.buffer,
      this.maxBytes,
      params.folder,
    );

    const storageKey = `${safeFolder}/${randomUUID()}${extension}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        Body: params.buffer,
        ContentType: mimeType,
      }),
    );

    const base = this.publicBaseUrl.replace(/\/+$/, '');
    return {
      storageKey,
      publicUrl: `${base}/${this.bucket}/${storageKey}`,
      mimeType,
      sizeBytes: params.buffer.length,
    };
  }

  async deleteFile(storageKey: string): Promise<void> {
    if (!this.client) return;

    await this.client
      .send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
        }),
      )
      .catch(() => undefined);
  }
}
