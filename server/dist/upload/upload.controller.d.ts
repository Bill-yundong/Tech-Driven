import { UploadService } from './upload.service';
declare class InitUploadDto {
    fileName: string;
    fileSize: number;
    fileHash: string;
    mimeType?: string;
}
declare class CheckFastUploadDto {
    fileHash: string;
    fileName: string;
}
export declare class UploadController {
    private readonly uploadService;
    constructor(uploadService: UploadService);
    checkFastUpload(checkDto: CheckFastUploadDto): Promise<{
        success: boolean;
        data: {
            canFastUpload: boolean;
            existingUrl?: string;
        };
    }>;
    initUpload(initDto: InitUploadDto): Promise<{
        success: boolean;
        data: import("./upload.service").UploadFileInfo;
    }>;
    uploadChunk(uploadId: string, chunkIndex: string, file: Express.Multer.File): Promise<{
        success: boolean;
        data: {
            uploadId: string;
            chunkIndex: number;
            uploaded: boolean;
        };
    }>;
    getUploadProgress(uploadId: string): Promise<{
        success: boolean;
        data: {
            uploadedChunks: number[];
            totalChunks: number;
            progress: number;
        };
    }>;
    completeUpload(uploadId: string): Promise<{
        success: boolean;
        data: {
            fileUrl: string;
            fileName: string;
            fileSize: number;
        };
    }>;
    cancelUpload(uploadId: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
export {};
