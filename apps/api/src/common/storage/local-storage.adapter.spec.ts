import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { LocalStorageAdapter } from './local-storage.adapter';

describe('LocalStorageAdapter', () => {
  let tmpDir: string;
  let adapter: LocalStorageAdapter;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bookbridge-upload-'));
    const config = {
      get: jest.fn((key: string, fallback?: unknown) => {
        if (key === 'LOCAL_UPLOAD_DIR') return tmpDir;
        if (key === 'MAX_IMAGE_SIZE_BYTES') return 1024;
        return fallback;
      }),
    } as unknown as ConfigService;
    adapter = new LocalStorageAdapter(config);
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('rejects non-image executable/text payloads even if named .jpg', async () => {
    await expect(
      adapter.saveImage({
        buffer: Buffer.from('MZfake-exe-payload'),
        originalName: 'evil.jpg',
        mimeType: 'image/jpeg',
        folder: 'listings',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects files exceeding max size', async () => {
    const bigBuffer = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2000)]);
    await expect(
      adapter.saveImage({
        buffer: bigBuffer,
        originalName: 'big.jpg',
        mimeType: 'image/jpeg',
        folder: 'listings',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('saves valid PNG magic-byte image with UUID key', async () => {
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const saved = await adapter.saveImage({
      buffer: pngBuffer,
      originalName: '../../secret.png',
      mimeType: 'image/png',
      folder: 'listings',
    });

    expect(saved.mimeType).toBe('image/png');
    expect(saved.storageKey).toMatch(/^listings\/[0-9a-f-]+\.png$/);
    expect(saved.publicUrl).toBe(`/uploads/${saved.storageKey}`);
  });
});
