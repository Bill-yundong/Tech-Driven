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
exports.FileService = void 0;
const common_1 = require("@nestjs/common");
const minio_service_1 = require("../minio/minio.service");
const redis_service_1 = require("../redis/redis.service");
let FileService = class FileService {
    constructor(minioService, redisService) {
        this.minioService = minioService;
        this.redisService = redisService;
    }
    async getFileList(prefix) {
        const objects = await this.minioService.listObjects(prefix, true);
        const fileList = [];
        for (const obj of objects) {
            if (obj.name && !obj.name.endsWith('/')) {
                try {
                    const stat = await this.minioService.statObject(obj.name);
                    const url = await this.minioService.getObjectUrl(obj.name);
                    fileList.push({
                        objectName: obj.name,
                        fileName: obj.name.split('/').pop() || obj.name,
                        size: stat.size,
                        lastModified: stat.lastModified,
                        contentType: stat.metaData?.['content-type'] || 'application/octet-stream',
                        url,
                    });
                }
                catch (error) {
                    console.warn(`获取文件信息失败: ${obj.name}`, error);
                }
            }
        }
        return fileList.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());
    }
    async getFileInfo(objectName) {
        try {
            const stat = await this.minioService.statObject(objectName);
            const url = await this.minioService.getObjectUrl(objectName);
            return {
                objectName,
                fileName: objectName.split('/').pop() || objectName,
                size: stat.size,
                lastModified: stat.lastModified,
                contentType: stat.metaData?.['content-type'] || 'application/octet-stream',
                url,
            };
        }
        catch (error) {
            throw new common_1.NotFoundException('文件不存在');
        }
    }
    async deleteFile(objectName) {
        try {
            await this.minioService.removeObject(objectName);
        }
        catch (error) {
            throw new common_1.NotFoundException('文件不存在');
        }
    }
    async getFileUrl(objectName, expires = 604800) {
        try {
            return await this.minioService.getObjectUrl(objectName, expires);
        }
        catch (error) {
            throw new common_1.NotFoundException('文件不存在');
        }
    }
};
exports.FileService = FileService;
exports.FileService = FileService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [minio_service_1.MinioService,
        redis_service_1.RedisService])
], FileService);
//# sourceMappingURL=file.service.js.map