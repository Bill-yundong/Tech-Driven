import { Response } from 'express';
import { FileService } from './file.service';
import { MinioService } from '../minio/minio.service';
export declare class FileController {
    private readonly fileService;
    private readonly minioService;
    constructor(fileService: FileService, minioService: MinioService);
    getFileList(prefix?: string): Promise<{
        success: boolean;
        data: import("./file.service").FileInfo[];
    }>;
    getFileInfo(objectName: string): Promise<{
        success: boolean;
        data: import("./file.service").FileInfo;
    }>;
    getFileUrl(objectName: string, expires?: string): Promise<{
        success: boolean;
        data: {
            url: string;
        };
    }>;
    downloadFile(objectName: string, res: Response): Promise<void>;
    deleteFile(objectName: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
