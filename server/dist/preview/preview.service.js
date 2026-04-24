"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PreviewService = void 0;
const common_1 = require("@nestjs/common");
const minio_service_1 = require("../minio/minio.service");
let PreviewService = class PreviewService {
    constructor(minioService) {
        this.minioService = minioService;
    }
    getFileType(fileName, mimeType) {
        if (mimeType) {
            if (mimeType === 'application/pdf')
                return 'pdf';
            if (mimeType.startsWith('video/'))
                return 'video';
            if (mimeType.startsWith('image/'))
                return 'image';
            if (mimeType.includes('word') ||
                mimeType.includes('excel') ||
                mimeType.includes('powerpoint') ||
                mimeType.includes('officedocument')) {
                return 'office';
            }
        }
        const ext = fileName.split('.').pop()?.toLowerCase() || '';
        if (ext === 'pdf')
            return 'pdf';
        const videoExtensions = ['mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv', 'flv', 'wmv'];
        if (videoExtensions.includes(ext))
            return 'video';
        const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico'];
        if (imageExtensions.includes(ext))
            return 'image';
        const officeExtensions = [
            'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
            'odt', 'ods', 'odp', 'rtf', 'txt'
        ];
        if (officeExtensions.includes(ext))
            return 'office';
        return 'other';
    }
    async getPreviewInfo(objectName) {
        const fileName = objectName.split('/').pop() || objectName;
        try {
            const stat = await this.minioService.statObject(objectName);
            const url = await this.minioService.getObjectUrl(objectName);
            const fileType = this.getFileType(fileName, stat.metaData?.['content-type']);
            const canPreview = ['pdf', 'video', 'image'].includes(fileType);
            return {
                fileType,
                url,
                fileName,
                canPreview,
            };
        }
        catch (error) {
            throw new common_1.BadRequestException('文件不存在');
        }
    }
    getSupportedPreviewTypes() {
        return [
            {
                type: 'pdf',
                description: 'PDF 文档',
                extensions: ['pdf'],
            },
            {
                type: 'video',
                description: '视频文件',
                extensions: ['mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv'],
            },
            {
                type: 'image',
                description: '图片文件',
                extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'],
            },
            {
                type: 'office',
                description: 'Office 文档（需第三方服务）',
                extensions: ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp'],
            },
        ];
    }
};
exports.PreviewService = PreviewService;
exports.PreviewService = PreviewService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [minio_service_1.MinioService])
], PreviewService);
//# sourceMappingURL=preview.service.js.map