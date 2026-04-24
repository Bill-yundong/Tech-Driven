import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as MinIO from 'minio';
import { Readable } from 'stream';

@Injectable()
export class MinioService implements OnModuleInit {
  private minioClient: MinIO.Client;
  private bucketName: string;
  private isInitialized = false;
  private initializationPromise: Promise<void> | null = null;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    this.createClient();
    
    this.tryInitialize().catch((err) => {
      console.warn('⚠️ MinIO 初始连接失败，将在后续操作中自动重试:', err.message);
      console.log('💡 提示: 请确保 MinIO 服务已启动 (默认端口: 9000)');
    });
  }

  private createClient(): void {
    const minioPort = this.configService.get<string>('MINIO_PORT', '9000');
    const minioUseSSL = this.configService.get<string>('MINIO_USE_SSL', 'false');
    
    this.minioClient = new MinIO.Client({
      endPoint: this.configService.get<string>('MINIO_ENDPOINT', 'localhost'),
      port: parseInt(minioPort, 10),
      useSSL: minioUseSSL.toLowerCase() === 'true',
      accessKey: this.configService.get<string>('MINIO_ACCESS_KEY', 'minioadmin'),
      secretKey: this.configService.get<string>('MINIO_SECRET_KEY', 'minioadmin'),
    });

    this.bucketName = this.configService.get<string>('MINIO_BUCKET', 'cloud-storage');
  }

  private async tryInitialize(): Promise<void> {
    if (this.isInitialized) return;
    
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this.initializeWithRetry(5, 2000);
    return this.initializationPromise;
  }

  private async initializeWithRetry(maxRetries: number, delayMs: number): Promise<void> {
    for (let i = 0; i < maxRetries; i++) {
      try {
        await this.ensureBucketExists();
        this.isInitialized = true;
        console.log('✅ MinIO 连接成功');
        return;
      } catch (err: any) {
        if (i === maxRetries - 1) {
          console.error('❌ MinIO 连接失败，已用尽重试次数');
          throw err;
        }
        console.warn(`⚠️ MinIO 连接失败，将在 ${delayMs}ms 后重试 (${i + 1}/${maxRetries}): ${err.message}`);
        await this.delay(delayMs);
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.isInitialized) {
      await this.tryInitialize();
    }
  }

  private async ensureBucketExists(): Promise<void> {
    const exists = await this.minioClient.bucketExists(this.bucketName);
    if (!exists) {
      await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
      const policy = this.getPublicPolicy();
      await this.minioClient.setBucketPolicy(this.bucketName, policy);
      console.log(`✅ MinIO Bucket 创建成功: ${this.bucketName}`);
    }
  }

  private getPublicPolicy(): string {
    return JSON.stringify({
      Version: '2012-10-17',
      Statement: [
        {
          Effect: 'Allow',
          Principal: { AWS: ['*'] },
          Action: ['s3:GetObject'],
          Resource: [`arn:aws:s3:::${this.bucketName}/*`],
        },
      ],
    });
  }

  async putObject(
    objectName: string,
    data: Readable | Buffer | string,
    size?: number,
    metaData?: MinIO.ItemBucketMetadata,
  ): Promise<string> {
    await this.ensureInitialized();
    await this.minioClient.putObject(this.bucketName, objectName, data, size, metaData);
    return objectName;
  }

  async getObject(objectName: string): Promise<Readable> {
    await this.ensureInitialized();
    return this.minioClient.getObject(this.bucketName, objectName);
  }

  async getObjectUrl(objectName: string, expires: number = 604800): Promise<string> {
    await this.ensureInitialized();
    return this.minioClient.presignedGetObject(this.bucketName, objectName, expires);
  }

  async removeObject(objectName: string): Promise<void> {
    await this.ensureInitialized();
    await this.minioClient.removeObject(this.bucketName, objectName);
  }

  async statObject(objectName: string): Promise<MinIO.BucketItemStat> {
    await this.ensureInitialized();
    return this.minioClient.statObject(this.bucketName, objectName);
  }

  async listObjects(prefix?: string, recursive?: boolean): Promise<MinIO.BucketItem[]> {
    await this.ensureInitialized();
    const objects: MinIO.BucketItem[] = [];
    const stream = this.minioClient.listObjects(this.bucketName, prefix, recursive);

    return new Promise((resolve, reject) => {
      stream.on('data', (obj) => objects.push(obj));
      stream.on('end', () => resolve(objects));
      stream.on('error', (err) => reject(err));
    });
  }

  async uploadPart(
    objectName: string,
    partNumber: number,
    data: Buffer,
    uploadId: string,
  ): Promise<string> {
    await this.ensureInitialized();
    const partObjectName = `${objectName}.part${partNumber}`;
    await this.minioClient.putObject(this.bucketName, partObjectName, data);
    return partObjectName;
  }

  async createMultipartUpload(objectName: string): Promise<string> {
    return objectName;
  }

  async completeMultipartUpload(
    objectName: string,
    uploadId: string,
    parts: any[],
  ): Promise<void> {
    await this.ensureInitialized();
    const partNames: string[] = [];
    for (let i = 0; i < parts.length; i++) {
      partNames.push(`${objectName}.part${i}`);
    }

    const chunks: Buffer[] = [];
    for (const partName of partNames) {
      const stream = await this.minioClient.getObject(this.bucketName, partName);
      const chunksFromStream: Buffer[] = [];
      for await (const chunk of stream) {
        chunksFromStream.push(chunk);
      }
      chunks.push(Buffer.concat(chunksFromStream));
    }

    const combinedBuffer = Buffer.concat(chunks);
    await this.minioClient.putObject(this.bucketName, objectName, combinedBuffer);

    for (const partName of partNames) {
      try {
        await this.minioClient.removeObject(this.bucketName, partName);
      } catch (error) {
        console.warn(`删除分片 ${partName} 失败:`, error);
      }
    }
  }

  isReady(): boolean {
    return this.isInitialized;
  }
}
