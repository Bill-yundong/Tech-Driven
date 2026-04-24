import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as MinIO from 'minio';
import { Readable } from 'stream';

@Injectable()
export class MinioService implements OnModuleInit {
  private minioClient: MinIO.Client;
  private bucketName: string;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    this.minioClient = new MinIO.Client({
      endPoint: this.configService.get<string>('MINIO_ENDPOINT', 'localhost'),
      port: this.configService.get<number>('MINIO_PORT', 9000),
      useSSL: this.configService.get<boolean>('MINIO_USE_SSL', false),
      accessKey: this.configService.get<string>('MINIO_ACCESS_KEY', 'minioadmin'),
      secretKey: this.configService.get<string>('MINIO_SECRET_KEY', 'minioadmin'),
    });

    this.bucketName = this.configService.get<string>('MINIO_BUCKET', 'cloud-storage');
    await this.ensureBucketExists();
  }

  private async ensureBucketExists(): Promise<void> {
    const exists = await this.minioClient.bucketExists(this.bucketName);
    if (!exists) {
      await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
      const policy = this.getPublicPolicy();
      await this.minioClient.setBucketPolicy(this.bucketName, policy);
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
    await this.minioClient.putObject(this.bucketName, objectName, data, size, metaData);
    return objectName;
  }

  async getObject(objectName: string): Promise<Readable> {
    return this.minioClient.getObject(this.bucketName, objectName);
  }

  async getObjectUrl(objectName: string, expires: number = 604800): Promise<string> {
    return this.minioClient.presignedGetObject(this.bucketName, objectName, expires);
  }

  async removeObject(objectName: string): Promise<void> {
    await this.minioClient.removeObject(this.bucketName, objectName);
  }

  async statObject(objectName: string): Promise<MinIO.BucketItemStat> {
    return this.minioClient.statObject(this.bucketName, objectName);
  }

  async listObjects(prefix?: string, recursive?: boolean): Promise<MinIO.BucketItem[]> {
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
    return this.minioClient.composeObject(
      [
        {
          Bucket: this.bucketName,
          Object: objectName,
        },
      ],
      this.bucketName,
      objectName,
    );
  }

  async createMultipartUpload(objectName: string): Promise<string> {
    return new Promise((resolve, reject) => {
      this.minioClient
        .listBuckets()
        .then(() => {
          resolve(objectName);
        })
        .catch(reject);
    });
  }

  async completeMultipartUpload(
    objectName: string,
    uploadId: string,
    parts: any[],
  ): Promise<void> {
    const etags = parts.map((part) => ({
      etag: part.etag,
      partNo: part.partNumber,
    }));

    const partsWithNames = parts.map((part, index) => ({
      Bucket: this.bucketName,
      Object: `${objectName}.part${index}`,
    }));

    await this.minioClient.composeObject(partsWithNames, this.bucketName, objectName);

    for (const part of partsWithNames) {
      await this.minioClient.removeObject(part.Bucket, part.Object);
    }
  }
}
