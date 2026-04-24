import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MinioModule } from './minio/minio.module';
import { RedisModule } from './redis/redis.module';
import { UploadModule } from './upload/upload.module';
import { FileModule } from './file/file.module';
import { PreviewModule } from './preview/preview.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    MinioModule,
    RedisModule,
    UploadModule,
    FileModule,
    PreviewModule,
  ],
})
export class AppModule {}
