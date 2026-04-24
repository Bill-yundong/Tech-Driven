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
exports.FileController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const file_service_1 = require("./file.service");
const minio_service_1 = require("../minio/minio.service");
let FileController = class FileController {
    constructor(fileService, minioService) {
        this.fileService = fileService;
        this.minioService = minioService;
    }
    async getFileList(prefix) {
        const files = await this.fileService.getFileList(prefix);
        return {
            success: true,
            data: files,
        };
    }
    async getFileInfo(objectName) {
        const fileInfo = await this.fileService.getFileInfo(objectName);
        return {
            success: true,
            data: fileInfo,
        };
    }
    async getFileUrl(objectName, expires) {
        const expiresSeconds = expires ? parseInt(expires, 10) : 604800;
        const url = await this.fileService.getFileUrl(objectName, expiresSeconds);
        return {
            success: true,
            data: { url },
        };
    }
    async downloadFile(objectName, res) {
        const stream = await this.minioService.getObject(objectName);
        const stat = await this.minioService.statObject(objectName);
        const fileName = objectName.split('/').pop() || objectName;
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
        res.setHeader('Content-Type', stat.metaData?.['content-type'] || 'application/octet-stream');
        res.setHeader('Content-Length', stat.size);
        stream.pipe(res);
    }
    async deleteFile(objectName) {
        await this.fileService.deleteFile(objectName);
        return {
            success: true,
            message: '文件已删除',
        };
    }
};
exports.FileController = FileController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: '获取文件列表' }),
    (0, swagger_1.ApiQuery)({ name: 'prefix', required: false, description: '路径前缀' }),
    __param(0, (0, common_1.Query)('prefix')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FileController.prototype, "getFileList", null);
__decorate([
    (0, common_1.Get)(':objectName/info'),
    (0, swagger_1.ApiOperation)({ summary: '获取文件信息' }),
    (0, swagger_1.ApiParam)({ name: 'objectName', description: '文件对象名' }),
    __param(0, (0, common_1.Param)('objectName')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FileController.prototype, "getFileInfo", null);
__decorate([
    (0, common_1.Get)(':objectName/url'),
    (0, swagger_1.ApiOperation)({ summary: '获取文件访问URL' }),
    (0, swagger_1.ApiParam)({ name: 'objectName', description: '文件对象名' }),
    (0, swagger_1.ApiQuery)({ name: 'expires', required: false, description: '过期时间（秒）' }),
    __param(0, (0, common_1.Param)('objectName')),
    __param(1, (0, common_1.Query)('expires')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], FileController.prototype, "getFileUrl", null);
__decorate([
    (0, common_1.Get)(':objectName/download'),
    (0, swagger_1.ApiOperation)({ summary: '下载文件' }),
    (0, swagger_1.ApiParam)({ name: 'objectName', description: '文件对象名' }),
    __param(0, (0, common_1.Param)('objectName')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], FileController.prototype, "downloadFile", null);
__decorate([
    (0, common_1.Delete)(':objectName'),
    (0, swagger_1.ApiOperation)({ summary: '删除文件' }),
    (0, swagger_1.ApiParam)({ name: 'objectName', description: '文件对象名' }),
    __param(0, (0, common_1.Param)('objectName')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FileController.prototype, "deleteFile", null);
exports.FileController = FileController = __decorate([
    (0, swagger_1.ApiTags)('文件管理'),
    (0, common_1.Controller)('files'),
    __metadata("design:paramtypes", [file_service_1.FileService,
        minio_service_1.MinioService])
], FileController);
//# sourceMappingURL=file.controller.js.map