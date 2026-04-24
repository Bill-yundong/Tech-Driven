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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const upload_service_1 = require("./upload.service");
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
class InitUploadDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InitUploadDto.prototype, "fileName", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], InitUploadDto.prototype, "fileSize", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], InitUploadDto.prototype, "fileHash", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], InitUploadDto.prototype, "mimeType", void 0);
class CheckFastUploadDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CheckFastUploadDto.prototype, "fileHash", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CheckFastUploadDto.prototype, "fileName", void 0);
let UploadController = class UploadController {
    constructor(uploadService) {
        this.uploadService = uploadService;
    }
    async checkFastUpload(checkDto) {
        const result = await this.uploadService.checkFastUpload(checkDto.fileHash, checkDto.fileName);
        return {
            success: true,
            data: result,
        };
    }
    async initUpload(initDto) {
        const result = await this.uploadService.initUpload({
            fileName: initDto.fileName,
            fileSize: initDto.fileSize,
            fileHash: initDto.fileHash,
            mimeType: initDto.mimeType || 'application/octet-stream',
        });
        return {
            success: true,
            data: result,
        };
    }
    async uploadChunk(uploadId, chunkIndex, file) {
        if (!file) {
            throw new common_1.BadRequestException('请选择要上传的分片');
        }
        const result = await this.uploadService.uploadChunk(uploadId, parseInt(chunkIndex, 10), file.buffer);
        return {
            success: true,
            data: result,
        };
    }
    async getUploadProgress(uploadId) {
        const result = await this.uploadService.getUploadProgress(uploadId);
        return {
            success: true,
            data: result,
        };
    }
    async completeUpload(uploadId) {
        const result = await this.uploadService.completeUpload(uploadId);
        return {
            success: true,
            data: result,
        };
    }
    async cancelUpload(uploadId) {
        await this.uploadService.cancelUpload(uploadId);
        return {
            success: true,
            message: '上传已取消',
        };
    }
};
exports.UploadController = UploadController;
__decorate([
    (0, common_1.Post)('check-fast-upload'),
    (0, swagger_1.ApiOperation)({ summary: '检查是否可以秒传' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CheckFastUploadDto]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "checkFastUpload", null);
__decorate([
    (0, common_1.Post)('init'),
    (0, swagger_1.ApiOperation)({ summary: '初始化分片上传' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [InitUploadDto]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "initUpload", null);
__decorate([
    (0, common_1.Post)('chunk/:uploadId/:chunkIndex'),
    (0, swagger_1.ApiOperation)({ summary: '上传分片' }),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('chunk')),
    __param(0, (0, common_1.Param)('uploadId')),
    __param(1, (0, common_1.Param)('chunkIndex')),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "uploadChunk", null);
__decorate([
    (0, common_1.Get)('progress/:uploadId'),
    (0, swagger_1.ApiOperation)({ summary: '获取上传进度' }),
    __param(0, (0, common_1.Param)('uploadId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "getUploadProgress", null);
__decorate([
    (0, common_1.Post)('complete/:uploadId'),
    (0, swagger_1.ApiOperation)({ summary: '完成上传（合并分片）' }),
    __param(0, (0, common_1.Param)('uploadId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "completeUpload", null);
__decorate([
    (0, common_1.Delete)(':uploadId'),
    (0, swagger_1.ApiOperation)({ summary: '取消上传' }),
    __param(0, (0, common_1.Param)('uploadId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], UploadController.prototype, "cancelUpload", null);
exports.UploadController = UploadController = __decorate([
    (0, swagger_1.ApiTags)('文件上传'),
    (0, common_1.Controller)('upload'),
    __metadata("design:paramtypes", [upload_service_1.UploadService])
], UploadController);
//# sourceMappingURL=upload.controller.js.map