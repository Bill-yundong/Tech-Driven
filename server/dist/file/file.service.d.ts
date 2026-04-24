import { MinioService } from '../minio/minio.service';
import { RedisService } from '../redis/redis.service';
export interface FileInfo {
    objectName: string;
    fileName: string;
    size: number;
    lastModified: Date;
    contentType: string;
    url: string;
}
export declare class FileService {
    private minioService;
    private redisService;
    constructor(minioService: MinioService, redisService: RedisService);
    getFileList(prefix?: string): Promise<FileInfo[]>;
    getFileInfo(objectName: string): Promise<FileInfo>;
    deleteFile(objectName: string): Promise<void>;
    getFileUrl(objectName: string, expires?: number): Promise<string>;
}
