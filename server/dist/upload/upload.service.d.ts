import { ConfigService } from '@nestjs/config';
import { MinioService } from '../minio/minio.service';
import { RedisService } from '../redis/redis.service';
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
export declare class UploadService {
    private configService;
    private minioService;
    private redisService;
    private chunkSize;
    constructor(configService: ConfigService, minioService: MinioService, redisService: RedisService);
    checkFastUpload(fileHash: string, fileName: string): Promise<{
        canFastUpload: boolean;
        existingUrl?: string;
    }>;
    initUpload(fileInfo: {
        fileName: string;
        fileSize: number;
        fileHash: string;
        mimeType: string;
    }): Promise<UploadFileInfo>;
    uploadChunk(uploadId: string, chunkIndex: number, chunkData: Buffer): Promise<{
        uploadId: string;
        chunkIndex: number;
        uploaded: boolean;
    }>;
    getUploadProgress(uploadId: string): Promise<{
        uploadedChunks: number[];
        totalChunks: number;
        progress: number;
    }>;
    completeUpload(uploadId: string): Promise<{
        fileUrl: string;
        fileName: string;
        fileSize: number;
    }>;
    private composeObjects;
    cancelUpload(uploadId: string): Promise<void>;
}
