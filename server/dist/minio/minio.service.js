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
exports.MinioService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const MinIO = require("minio");
let MinioService = class MinioService {
    constructor(configService) {
        this.configService = configService;
        this.isInitialized = false;
        this.initializationPromise = null;
    }
    async onModuleInit() {
        this.createClient();
        this.tryInitialize().catch((err) => {
            console.warn('⚠️ MinIO 初始连接失败，将在后续操作中自动重试:', err.message);
            console.log('💡 提示: 请确保 MinIO 服务已启动 (默认端口: 9000)');
        });
    }
    createClient() {
        const minioPort = this.configService.get('MINIO_PORT', '9000');
        const minioUseSSL = this.configService.get('MINIO_USE_SSL', 'false');
        this.minioClient = new MinIO.Client({
            endPoint: this.configService.get('MINIO_ENDPOINT', 'localhost'),
            port: parseInt(minioPort, 10),
            useSSL: minioUseSSL.toLowerCase() === 'true',
            accessKey: this.configService.get('MINIO_ACCESS_KEY', 'minioadmin'),
            secretKey: this.configService.get('MINIO_SECRET_KEY', 'minioadmin'),
        });
        this.bucketName = this.configService.get('MINIO_BUCKET', 'cloud-storage');
    }
    async tryInitialize() {
        if (this.isInitialized)
            return;
        if (this.initializationPromise) {
            return this.initializationPromise;
        }
        this.initializationPromise = this.initializeWithRetry(5, 2000);
        return this.initializationPromise;
    }
    async initializeWithRetry(maxRetries, delayMs) {
        for (let i = 0; i < maxRetries; i++) {
            try {
                await this.ensureBucketExists();
                this.isInitialized = true;
                console.log('✅ MinIO 连接成功');
                return;
            }
            catch (err) {
                if (i === maxRetries - 1) {
                    console.error('❌ MinIO 连接失败，已用尽重试次数');
                    throw err;
                }
                console.warn(`⚠️ MinIO 连接失败，将在 ${delayMs}ms 后重试 (${i + 1}/${maxRetries}): ${err.message}`);
                await this.delay(delayMs);
            }
        }
    }
    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
    async ensureInitialized() {
        if (!this.isInitialized) {
            await this.tryInitialize();
        }
    }
    async ensureBucketExists() {
        const exists = await this.minioClient.bucketExists(this.bucketName);
        if (!exists) {
            await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
            const policy = this.getPublicPolicy();
            await this.minioClient.setBucketPolicy(this.bucketName, policy);
            console.log(`✅ MinIO Bucket 创建成功: ${this.bucketName}`);
        }
    }
    getPublicPolicy() {
        return JSON.stringify({
            Version: '2012-10-17',
            Statement: [
                {
                    Effect: 'Allow',
                    Principal: { AWS: ['*'] },
                    Action: ['s3:GetObject'],
                    Resource: [`arn:aws:s3:::${this.bucketName}/*`],
                },
            ],
        });
    }
    async putObject(objectName, data, size, metaData) {
        await this.ensureInitialized();
        await this.minioClient.putObject(this.bucketName, objectName, data, size, metaData);
        return objectName;
    }
    async getObject(objectName) {
        await this.ensureInitialized();
        return this.minioClient.getObject(this.bucketName, objectName);
    }
    async getObjectUrl(objectName, expires = 604800) {
        await this.ensureInitialized();
        return this.minioClient.presignedGetObject(this.bucketName, objectName, expires);
    }
    async removeObject(objectName) {
        await this.ensureInitialized();
        await this.minioClient.removeObject(this.bucketName, objectName);
    }
    async statObject(objectName) {
        await this.ensureInitialized();
        return this.minioClient.statObject(this.bucketName, objectName);
    }
    async listObjects(prefix, recursive) {
        await this.ensureInitialized();
        const objects = [];
        const stream = this.minioClient.listObjects(this.bucketName, prefix, recursive);
        return new Promise((resolve, reject) => {
            stream.on('data', (obj) => objects.push(obj));
            stream.on('end', () => resolve(objects));
            stream.on('error', (err) => reject(err));
        });
    }
    async uploadPart(objectName, partNumber, data, uploadId) {
        await this.ensureInitialized();
        const partObjectName = `${objectName}.part${partNumber}`;
        await this.minioClient.putObject(this.bucketName, partObjectName, data);
        return partObjectName;
    }
    async createMultipartUpload(objectName) {
        return objectName;
    }
    async completeMultipartUpload(objectName, uploadId, parts) {
        await this.ensureInitialized();
        const partNames = [];
        for (let i = 0; i < parts.length; i++) {
            partNames.push(`${objectName}.part${i}`);
        }
        const chunks = [];
        for (const partName of partNames) {
            const stream = await this.minioClient.getObject(this.bucketName, partName);
            const chunksFromStream = [];
            for await (const chunk of stream) {
                chunksFromStream.push(chunk);
            }
            chunks.push(Buffer.concat(chunksFromStream));
        }
        const combinedBuffer = Buffer.concat(chunks);
        await this.minioClient.putObject(this.bucketName, objectName, combinedBuffer);
        for (const partName of partNames) {
            try {
                await this.minioClient.removeObject(this.bucketName, partName);
            }
            catch (error) {
                console.warn(`删除分片 ${partName} 失败:`, error);
            }
        }
    }
    isReady() {
        return this.isInitialized;
    }
};
exports.MinioService = MinioService;
exports.MinioService = MinioService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], MinioService);
//# sourceMappingURL=minio.service.js.map