import { Module } from '@nestjs/common';
import { FileController } from './file.controller';
import { FileService } from './file.service';
import { MinioModule } from '../minio/minio.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [MinioModule, RedisModule],
  controllers: [FileController],
  providers: [FileService],
})
export class FileModule {}
