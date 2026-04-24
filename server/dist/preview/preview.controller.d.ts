import { PreviewService, FileType } from './preview.service';
export declare class PreviewController {
    private readonly previewService;
    constructor(previewService: PreviewService);
    getSupportedPreviewTypes(): {
        success: boolean;
        data: {
            type: FileType;
            description: string;
            extensions: string[];
        }[];
    };
    getPreviewInfo(objectName: string): Promise<{
        success: boolean;
        data: {
            fileType: FileType;
            url: string;
            fileName: string;
            canPreview: boolean;
        };
    }>;
    getFileType(fileName: string, mimeType?: string): {
        success: boolean;
        data: {
            fileType: FileType;
        };
    };
}
