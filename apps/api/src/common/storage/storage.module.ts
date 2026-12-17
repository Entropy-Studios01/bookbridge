import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalStorageAdapter } from './local-storage.adapter';
import { S3StorageAdapter } from './s3-storage.adapter';
import { STORAGE_ADAPTER } from './storage.adapter';

@Global()
@Module({
  providers: [
    LocalStorageAdapter,
    S3StorageAdapter,
    {
      provide: STORAGE_ADAPTER,
      inject: [ConfigService, LocalStorageAdapter, S3StorageAdapter],
      useFactory: (
        configService: ConfigService,
        localAdapter: LocalStorageAdapter,
        s3Adapter: S3StorageAdapter,
      ) => {
        const driver = configService.get<string>('STORAGE_DRIVER', 'local');
        return driver === 's3' ? s3Adapter : localAdapter;
      },
    },
  ],
  exports: [STORAGE_ADAPTER, LocalStorageAdapter, S3StorageAdapter],
})
export class StorageModule {}
