import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';
import { MinioModule } from '../minio/minio.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [MinioModule, RedisModule],
  controllers: [UploadController],
  providers: [UploadService],
})
export class UploadModule {}
