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
    }
    async onModuleInit() {
        this.minioClient = new MinIO.Client({
            endPoint: this.configService.get('MINIO_ENDPOINT', 'localhost'),
            port: this.configService.get('MINIO_PORT', 9000),
            useSSL: this.configService.get('MINIO_USE_SSL', false),
            accessKey: this.configService.get('MINIO_ACCESS_KEY', 'minioadmin'),
            secretKey: this.configService.get('MINIO_SECRET_KEY', 'minioadmin'),
        });
        this.bucketName = this.configService.get('MINIO_BUCKET', 'cloud-storage');
        await this.ensureBucketExists();
    }
    async ensureBucketExists() {
        const exists = await this.minioClient.bucketExists(this.bucketName);
        if (!exists) {
            await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
            const policy = this.getPublicPolicy();
            await this.minioClient.setBucketPolicy(this.bucketName, policy);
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
        await this.minioClient.putObject(this.bucketName, objectName, data, size, metaData);
        return objectName;
    }
    async getObject(objectName) {
        return this.minioClient.getObject(this.bucketName, objectName);
    }
    async getObjectUrl(objectName, expires = 604800) {
        return this.minioClient.presignedGetObject(this.bucketName, objectName, expires);
    }
    async removeObject(objectName) {
        await this.minioClient.removeObject(this.bucketName, objectName);
    }
    async statObject(objectName) {
        return this.minioClient.statObject(this.bucketName, objectName);
    }
    async listObjects(prefix, recursive) {
        const objects = [];
        const stream = this.minioClient.listObjects(this.bucketName, prefix, recursive);
        return new Promise((resolve, reject) => {
            stream.on('data', (obj) => objects.push(obj));
            stream.on('end', () => resolve(objects));
            stream.on('error', (err) => reject(err));
        });
    }
    async uploadPart(objectName, partNumber, data, uploadId) {
        return this.minioClient.composeObject([
            {
                Bucket: this.bucketName,
                Object: objectName,
            },
        ], this.bucketName, objectName);
    }
    async createMultipartUpload(objectName) {
        return new Promise((resolve, reject) => {
            this.minioClient
                .listBuckets()
                .then(() => {
                resolve(objectName);
            })
                .catch(reject);
        });
    }
    async completeMultipartUpload(objectName, uploadId, parts) {
        const etags = parts.map((part) => ({
            etag: part.etag,
            partNo: part.partNumber,
        }));
        const partsWithNames = parts.map((part, index) => ({
            Bucket: this.bucketName,
            Object: `${objectName}.part${index}`,
        }));
        await this.minioClient.composeObject(partsWithNames, this.bucketName, objectName);
        for (const part of partsWithNames) {
            await this.minioClient.removeObject(part.Bucket, part.Object);
        }
    }
};
exports.MinioService = MinioService;
exports.MinioService = MinioService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], MinioService);
//# sourceMappingURL=minio.service.js.map