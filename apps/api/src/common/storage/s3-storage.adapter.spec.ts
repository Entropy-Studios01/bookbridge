import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3StorageAdapter } from './s3-storage.adapter';

describe('S3StorageAdapter', () => {
  it('throws ServiceUnavailableException when S3 credentials are missing', async () => {
    const configService = {
      get: jest.fn((_key: string, fallback: unknown) => fallback),
    } as unknown as ConfigService;

    const adapter = new S3StorageAdapter(configService);
    await expect(
      adapter.saveImage({
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        originalName: 'cover.png',
        mimeType: 'image/png',
        folder: 'listings',
      }),
    ).rejects.toThrow(ServiceUnavailableException);

    await expect(adapter.deleteFile('listings/missing.png')).resolves.toBeUndefined();
  });

  it('uploads validated images and builds public URL when configured', async () => {
    const configMap: Record<string, unknown> = {
      MAX_IMAGE_SIZE_BYTES: 5 * 1024 * 1024,
      S3_BUCKET: 'bookbridge',
      S3_ENDPOINT: 'http://localhost:9000',
      S3_REGION: 'us-east-1',
      S3_ACCESS_KEY_ID: 'minioadmin',
      S3_SECRET_ACCESS_KEY: 'minioadmin123',
      S3_PUBLIC_BASE_URL: 'https://cdn.example.com/',
    };
    const configService = {
      get: jest.fn((key: string, fallback: unknown) => configMap[key] ?? fallback),
    } as unknown as ConfigService;

    const adapter = new S3StorageAdapter(configService);
    const sendMock = jest.fn().mockResolvedValue({});
    (adapter as unknown as { client: { send: jest.Mock } }).client = { send: sendMock };

    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const saved = await adapter.saveImage({
      buffer: pngHeader,
      originalName: 'book.png',
      mimeType: 'image/png',
      folder: 'listings',
    });

    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(saved.mimeType).toBe('image/png');
    expect(saved.storageKey).toMatch(/^listings\/.*\.png$/);
    expect(saved.publicUrl).toBe(`https://cdn.example.com/bookbridge/${saved.storageKey}`);

    await adapter.deleteFile(saved.storageKey);
    expect(sendMock).toHaveBeenCalledTimes(2);
  });
});
