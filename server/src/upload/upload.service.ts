import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MinioService } from '../minio/minio.service';
import { RedisService } from '../redis/redis.service';
import { v4 as uuidv4 } from 'uuid';
import { Readable } from 'stream';

export interface UploadFileInfo {
  fileName: string;
  fileSize: number;
  fileHash: string;
  mimeType: string;
  totalChunks: number;
  uploadId: string;
}

export interface ChunkUploadInfo {
  uploadId: string;
  chunkIndex: number;
  totalChunks: number;
  fileHash: string;
  fileName: string;
}

@Injectable()
export class UploadService {
  private chunkSize: number;

  constructor(
    private configService: ConfigService,
    private minioService: MinioService,
    private redisService: RedisService,
  ) {
    this.chunkSize = this.configService.get<number>('CHUNK_SIZE', 5 * 1024 * 1024);
  }

  async checkFastUpload(fileHash: string, fileName: string): Promise<{
    canFastUpload: boolean;
    existingUrl?: string;
  }> {
    const result = await this.redisService.checkFileByHash(fileHash);
    
    if (result.exists && result.objectName) {
      try {
        const url = await this.minioService.getObjectUrl(result.objectName);
        return {
          canFastUpload: true,
          existingUrl: url,
        };
      } catch (error) {
        return { canFastUpload: false };
      }
    }
    
    return { canFastUpload: false };
  }

  async initUpload(fileInfo: {
    fileName: string;
    fileSize: number;
    fileHash: string;
    mimeType: string;
  }): Promise<UploadFileInfo> {
    const { fileName, fileSize, fileHash, mimeType } = fileInfo;
    
    const fastUploadResult = await this.checkFastUpload(fileHash, fileName);
    if (fastUploadResult.canFastUpload) {
      throw new BadRequestException('文件已存在，可以使用秒传功能');
    }

    const totalChunks = Math.ceil(fileSize / this.chunkSize);
    const uploadId = uuidv4();
    
    const extension = fileName.split('.').pop();
    const objectName = `${uuidv4()}.${extension}`;

    await this.redisService.hset(`upload:${uploadId}`, 'fileHash', fileHash);
    await this.redisService.hset(`upload:${uploadId}`, 'fileName', fileName);
    await this.redisService.hset(`upload:${uploadId}`, 'objectName', objectName);
    await this.redisService.hset(`upload:${uploadId}`, 'totalChunks', totalChunks.toString());
    await this.redisService.hset(`upload:${uploadId}`, 'mimeType', mimeType);
    await this.redisService.expire(`upload:${uploadId}`, 86400);

    return {
      fileName,
      fileSize,
      fileHash,
      mimeType,
      totalChunks,
      uploadId,
    };
  }

  async uploadChunk(
    uploadId: string,
    chunkIndex: number,
    chunkData: Buffer,
  ): Promise<{
    uploadId: string;
    chunkIndex: number;
    uploaded: boolean;
  }> {
    const uploadInfo = await this.redisService.hgetall(`upload:${uploadId}`);
    
    if (!uploadInfo || Object.keys(uploadInfo).length === 0) {
      throw new BadRequestException('上传任务不存在或已过期');
    }

    const objectName = uploadInfo.objectName;
    const partObjectName = `${objectName}.part${chunkIndex}`;

    await this.minioService.putObject(partObjectName, chunkData);

    await this.redisService.storeUploadProgress(uploadId, chunkIndex);

    return {
      uploadId,
      chunkIndex,
      uploaded: true,
    };
  }

  async getUploadProgress(uploadId: string): Promise<{
    uploadedChunks: number[];
    totalChunks: number;
    progress: number;
  }> {
    const progress = await this.redisService.getUploadProgress(uploadId);
    
    if (progress.totalChunks === 0) {
      throw new BadRequestException('上传任务不存在');
    }

    return {
      ...progress,
      progress: progress.totalChunks > 0 
        ? Math.round((progress.uploadedChunks.length / progress.totalChunks) * 100)
        : 0,
    };
  }

  async completeUpload(uploadId: string): Promise<{
    fileUrl: string;
    fileName: string;
    fileSize: number;
  }> {
    const uploadInfo = await this.redisService.hgetall(`upload:${uploadId}`);
    
    if (!uploadInfo || Object.keys(uploadInfo).length === 0) {
      throw new BadRequestException('上传任务不存在');
    }

    const progress = await this.redisService.getUploadProgress(uploadId);
    const totalChunks = parseInt(uploadInfo.totalChunks, 10);

    if (progress.uploadedChunks.length !== totalChunks) {
      throw new BadRequestException(
        `分片不完整，已上传 ${progress.uploadedChunks.length}/${totalChunks}`,
      );
    }

    const objectName = uploadInfo.objectName;
    const fileHash = uploadInfo.fileHash;
    const fileName = uploadInfo.fileName;

    const partObjects = [];
    for (let i = 0; i < totalChunks; i++) {
      partObjects.push({
        Bucket: this.configService.get<string>('MINIO_BUCKET', 'cloud-storage'),
        Object: `${objectName}.part${i}`,
      });
    }

    try {
      await this.composeObjects(partObjects, objectName);
    } catch (error) {
      throw new BadRequestException('合并文件失败');
    }

    for (const part of partObjects) {
      try {
        await this.minioService.removeObject(part.Object);
      } catch (error) {
        console.warn(`删除分片 ${part.Object} 失败:`, error);
      }
    }

    await this.redisService.storeFileHash(fileHash, objectName);

    await this.redisService.clearUploadProgress(uploadId);

    const fileUrl = await this.minioService.getObjectUrl(objectName);
    const stat = await this.minioService.statObject(objectName);

    return {
      fileUrl,
      fileName,
      fileSize: stat.size,
    };
  }

  private async composeObjects(
    sourceObjects: { Bucket: string; Object: string }[],
    destinationObject: string,
  ): Promise<void> {
    const chunks: Buffer[] = [];
    
    for (const source of sourceObjects) {
      const stream = await this.minioService.getObject(source.Object);
      
      const chunksFromStream: Buffer[] = [];
      for await (const chunk of stream) {
        chunksFromStream.push(chunk);
      }
      chunks.push(Buffer.concat(chunksFromStream));
    }

    const combinedBuffer = Buffer.concat(chunks);
    await this.minioService.putObject(destinationObject, combinedBuffer);
  }

  async cancelUpload(uploadId: string): Promise<void> {
    const uploadInfo = await this.redisService.hgetall(`upload:${uploadId}`);
    
    if (!uploadInfo || Object.keys(uploadInfo).length === 0) {
      return;
    }

    const objectName = uploadInfo.objectName;
    const totalChunks = parseInt(uploadInfo.totalChunks, 10);

    for (let i = 0; i < totalChunks; i++) {
      try {
        await this.minioService.removeObject(`${objectName}.part${i}`);
      } catch (error) {
        console.warn(`删除分片 ${objectName}.part${i} 失败:`, error);
      }
    }

    await this.redisService.clearUploadProgress(uploadId);
  }
}
