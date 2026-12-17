export const STORAGE_ADAPTER = 'STORAGE_ADAPTER';

export interface StoredFileResult {
  storageKey: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
}

export interface StorageAdapter {
  saveImage(params: {
    buffer: Buffer;
    originalName: string;
    mimeType: string;
    folder: string;
  }): Promise<StoredFileResult>;

  deleteFile(storageKey: string): Promise<void>;
}
