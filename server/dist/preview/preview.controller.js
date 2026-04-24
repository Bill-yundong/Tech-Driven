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
exports.PreviewController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const preview_service_1 = require("./preview.service");
let PreviewController = class PreviewController {
    constructor(previewService) {
        this.previewService = previewService;
    }
    getSupportedPreviewTypes() {
        const types = this.previewService.getSupportedPreviewTypes();
        return {
            success: true,
            data: types,
        };
    }
    async getPreviewInfo(objectName) {
        const info = await this.previewService.getPreviewInfo(objectName);
        return {
            success: true,
            data: info,
        };
    }
    getFileType(fileName, mimeType) {
        const fileType = this.previewService.getFileType(fileName, mimeType);
        return {
            success: true,
            data: { fileType },
        };
    }
};
exports.PreviewController = PreviewController;
__decorate([
    (0, common_1.Get)('types'),
    (0, swagger_1.ApiOperation)({ summary: '获取支持的预览类型' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PreviewController.prototype, "getSupportedPreviewTypes", null);
__decorate([
    (0, common_1.Get)(':objectName'),
    (0, swagger_1.ApiOperation)({ summary: '获取文件预览信息' }),
    (0, swagger_1.ApiParam)({ name: 'objectName', description: '文件对象名' }),
    __param(0, (0, common_1.Param)('objectName')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PreviewController.prototype, "getPreviewInfo", null);
__decorate([
    (0, common_1.Get)('type/:fileName'),
    (0, swagger_1.ApiOperation)({ summary: '根据文件名判断文件类型' }),
    (0, swagger_1.ApiParam)({ name: 'fileName', description: '文件名' }),
    (0, swagger_1.ApiQuery)({ name: 'mimeType', required: false, description: 'MIME 类型' }),
    __param(0, (0, common_1.Param)('fileName')),
    __param(1, (0, common_1.Query)('mimeType')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], PreviewController.prototype, "getFileType", null);
exports.PreviewController = PreviewController = __decorate([
    (0, swagger_1.ApiTags)('文件预览'),
    (0, common_1.Controller)('preview'),
    __metadata("design:paramtypes", [preview_service_1.PreviewService])
], PreviewController);
//# sourceMappingURL=preview.controller.js.map