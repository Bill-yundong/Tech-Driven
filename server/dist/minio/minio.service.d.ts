import { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as MinIO from 'minio';
import { Readable } from 'stream';
export declare class MinioService implements OnModuleInit {
    private configService;
    private minioClient;
    private bucketName;
    constructor(configService: ConfigService);
    onModuleInit(): Promise<void>;
    private ensureBucketExists;
    private getPublicPolicy;
    putObject(objectName: string, data: Readable | Buffer | string, size?: number, metaData?: MinIO.ItemBucketMetadata): Promise<string>;
    getObject(objectName: string): Promise<Readable>;
    getObjectUrl(objectName: string, expires?: number): Promise<string>;
    removeObject(objectName: string): Promise<void>;
    statObject(objectName: string): Promise<MinIO.BucketItemStat>;
    listObjects(prefix?: string, recursive?: boolean): Promise<MinIO.BucketItem[]>;
    uploadPart(objectName: string, partNumber: number, data: Buffer, uploadId: string): Promise<string>;
    createMultipartUpload(objectName: string): Promise<string>;
    completeMultipartUpload(objectName: string, uploadId: string, parts: any[]): Promise<void>;
}
