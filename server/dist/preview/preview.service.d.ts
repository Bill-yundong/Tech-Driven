import { MinioService } from '../minio/minio.service';
export type FileType = 'pdf' | 'video' | 'image' | 'office' | 'other';
export declare class PreviewService {
    private minioService;
    constructor(minioService: MinioService);
    getFileType(fileName: string, mimeType?: string): FileType;
    getPreviewInfo(objectName: string): Promise<{
        fileType: FileType;
        url: string;
        fileName: string;
        canPreview: boolean;
    }>;
    getSupportedPreviewTypes(): {
        type: FileType;
        description: string;
        extensions: string[];
    }[];
}
