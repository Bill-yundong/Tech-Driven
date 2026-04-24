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
exports.UploadService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const minio_service_1 = require("../minio/minio.service");
const redis_service_1 = require("../redis/redis.service");
const uuid_1 = require("uuid");
let UploadService = class UploadService {
    constructor(configService, minioService, redisService) {
        this.configService = configService;
        this.minioService = minioService;
        this.redisService = redisService;
        this.chunkSize = this.configService.get('CHUNK_SIZE', 5 * 1024 * 1024);
    }
    async checkFastUpload(fileHash, fileName) {
        const result = await this.redisService.checkFileByHash(fileHash);
        if (result.exists && result.objectName) {
            try {
                const url = await this.minioService.getObjectUrl(result.objectName);
                return {
                    canFastUpload: true,
                    existingUrl: url,
                };
            }
            catch (error) {
                return { canFastUpload: false };
            }
        }
        return { canFastUpload: false };
    }
    async initUpload(fileInfo) {
        const { fileName, fileSize, fileHash, mimeType } = fileInfo;
        const fastUploadResult = await this.checkFastUpload(fileHash, fileName);
        if (fastUploadResult.canFastUpload) {
            throw new common_1.BadRequestException('文件已存在，可以使用秒传功能');
        }
        const totalChunks = Math.ceil(fileSize / this.chunkSize);
        const uploadId = (0, uuid_1.v4)();
        const extension = fileName.split('.').pop();
        const objectName = `${(0, uuid_1.v4)()}.${extension}`;
        await this.redisService.hset(`upload:${uploadId}`, 'fileHash', fileHash);
        await this.redisService.hset(`upload:${uploadId}`, 'fileName', fileName);
        await this.redisService.hset(`upload:${uploadId}`, 'objectName', objectName);
        await this.redisService.hset(`upload:${uploadId}`, 'totalChunks', totalChunks.toString());
        await this.redisService.hset(`upload:${uploadId}`, 'mimeType', mimeType);
        await this.redisService.expire(`upload:${uploadId}`, 86400);
        return {
            fileName,
            fileSize,
            fileHash,
            mimeType,
            totalChunks,
            uploadId,
        };
    }
    async uploadChunk(uploadId, chunkIndex, chunkData) {
        const uploadInfo = await this.redisService.hgetall(`upload:${uploadId}`);
        if (!uploadInfo || Object.keys(uploadInfo).length === 0) {
            throw new common_1.BadRequestException('上传任务不存在或已过期');
        }
        const objectName = uploadInfo.objectName;
        const partObjectName = `${objectName}.part${chunkIndex}`;
        await this.minioService.putObject(partObjectName, chunkData);
        await this.redisService.storeUploadProgress(uploadId, chunkIndex);
        return {
            uploadId,
            chunkIndex,
            uploaded: true,
        };
    }
    async getUploadProgress(uploadId) {
        const progress = await this.redisService.getUploadProgress(uploadId);
        if (progress.totalChunks === 0) {
            throw new common_1.BadRequestException('上传任务不存在');
        }
        return {
            ...progress,
            progress: progress.totalChunks > 0
                ? Math.round((progress.uploadedChunks.length / progress.totalChunks) * 100)
                : 0,
        };
    }
    async completeUpload(uploadId) {
        const uploadInfo = await this.redisService.hgetall(`upload:${uploadId}`);
        if (!uploadInfo || Object.keys(uploadInfo).length === 0) {
            throw new common_1.BadRequestException('上传任务不存在');
        }
        const progress = await this.redisService.getUploadProgress(uploadId);
        const totalChunks = parseInt(uploadInfo.totalChunks, 10);
        if (progress.uploadedChunks.length !== totalChunks) {
            throw new common_1.BadRequestException(`分片不完整，已上传 ${progress.uploadedChunks.length}/${totalChunks}`);
        }
        const objectName = uploadInfo.objectName;
        const fileHash = uploadInfo.fileHash;
        const fileName = uploadInfo.fileName;
        const partObjects = [];
        for (let i = 0; i < totalChunks; i++) {
            partObjects.push({
                Bucket: this.configService.get('MINIO_BUCKET', 'cloud-storage'),
                Object: `${objectName}.part${i}`,
            });
        }
        try {
            await this.composeObjects(partObjects, objectName);
        }
        catch (error) {
            throw new common_1.BadRequestException('合并文件失败');
        }
        for (const part of partObjects) {
            try {
                await this.minioService.removeObject(part.Object);
            }
            catch (error) {
                console.warn(`删除分片 ${part.Object} 失败:`, error);
            }
        }
        await this.redisService.storeFileHash(fileHash, objectName);
        await this.redisService.clearUploadProgress(uploadId);
        const fileUrl = await this.minioService.getObjectUrl(objectName);
        const stat = await this.minioService.statObject(objectName);
        return {
            fileUrl,
            fileName,
            fileSize: stat.size,
        };
    }
    async composeObjects(sourceObjects, destinationObject) {
        const chunks = [];
        for (const source of sourceObjects) {
            const stream = await this.minioService.getObject(source.Object);
            const chunksFromStream = [];
            for await (const chunk of stream) {
                chunksFromStream.push(chunk);
            }
            chunks.push(Buffer.concat(chunksFromStream));
        }
        const combinedBuffer = Buffer.concat(chunks);
        await this.minioService.putObject(destinationObject, combinedBuffer);
    }
    async cancelUpload(uploadId) {
        const uploadInfo = await this.redisService.hgetall(`upload:${uploadId}`);
        if (!uploadInfo || Object.keys(uploadInfo).length === 0) {
            return;
        }
        const objectName = uploadInfo.objectName;
        const totalChunks = parseInt(uploadInfo.totalChunks, 10);
        for (let i = 0; i < totalChunks; i++) {
            try {
                await this.minioService.removeObject(`${objectName}.part${i}`);
            }
            catch (error) {
                console.warn(`删除分片 ${objectName}.part${i} 失败:`, error);
            }
        }
        await this.redisService.clearUploadProgress(uploadId);
    }
};
exports.UploadService = UploadService;
exports.UploadService = UploadService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        minio_service_1.MinioService,
        redis_service_1.RedisService])
], UploadService);
//# sourceMappingURL=upload.service.js.map