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
exports.RedisService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ioredis_1 = require("ioredis");
let RedisService = class RedisService {
    constructor(configService) {
        this.configService = configService;
    }
    async onModuleInit() {
        const host = this.configService.get('REDIS_HOST', 'localhost');
        const portStr = this.configService.get('REDIS_PORT', '6379');
        const password = this.configService.get('REDIS_PASSWORD', '');
        this.redisClient = new ioredis_1.default({
            host,
            port: parseInt(portStr, 10),
            password: password || undefined,
        });
        this.redisClient.on('connect', () => {
            console.log('✅ Redis 连接成功');
        });
        this.redisClient.on('error', (err) => {
            console.error('❌ Redis 连接失败:', err);
        });
    }
    async onModuleDestroy() {
        await this.redisClient.disconnect();
    }
    getClient() {
        return this.redisClient;
    }
    async set(key, value, ttl) {
        if (ttl) {
            await this.redisClient.set(key, value, 'EX', ttl);
        }
        else {
            await this.redisClient.set(key, value);
        }
    }
    async get(key) {
        return this.redisClient.get(key);
    }
    async del(key) {
        await this.redisClient.del(key);
    }
    async exists(key) {
        const result = await this.redisClient.exists(key);
        return result === 1;
    }
    async hset(key, field, value) {
        await this.redisClient.hset(key, field, value);
    }
    async hget(key, field) {
        return this.redisClient.hget(key, field);
    }
    async hgetall(key) {
        return this.redisClient.hgetall(key);
    }
    async hdel(key, field) {
        await this.redisClient.hdel(key, field);
    }
    async sadd(key, ...members) {
        await this.redisClient.sadd(key, ...members);
    }
    async smembers(key) {
        return this.redisClient.smembers(key);
    }
    async sismember(key, member) {
        const result = await this.redisClient.sismember(key, member);
        return result === 1;
    }
    async expire(key, seconds) {
        await this.redisClient.expire(key, seconds);
    }
    async ttl(key) {
        return this.redisClient.ttl(key);
    }
    async incr(key) {
        return this.redisClient.incr(key);
    }
    async decr(key) {
        return this.redisClient.decr(key);
    }
    async checkFileByHash(fileHash) {
        const objectName = await this.get(`file:hash:${fileHash}`);
        return {
            exists: !!objectName,
            objectName: objectName || undefined,
        };
    }
    async storeFileHash(fileHash, objectName, ttl) {
        await this.set(`file:hash:${fileHash}`, objectName, ttl);
    }
    async getUploadProgress(uploadId) {
        const data = await this.hgetall(`upload:${uploadId}`);
        if (!data || Object.keys(data).length === 0) {
            return { uploadedChunks: [], totalChunks: 0 };
        }
        const uploadedChunks = [];
        let totalChunks = 0;
        for (const [key, value] of Object.entries(data)) {
            if (key === 'totalChunks') {
                totalChunks = parseInt(value, 10);
            }
            else if (key.startsWith('chunk:')) {
                const chunkIndex = parseInt(key.replace('chunk:', ''), 10);
                if (value === 'true') {
                    uploadedChunks.push(chunkIndex);
                }
            }
        }
        return { uploadedChunks, totalChunks };
    }
    async storeUploadProgress(uploadId, chunkIndex, totalChunks) {
        if (totalChunks !== undefined) {
            await this.hset(`upload:${uploadId}`, 'totalChunks', totalChunks.toString());
        }
        await this.hset(`upload:${uploadId}`, `chunk:${chunkIndex}`, 'true');
        await this.expire(`upload:${uploadId}`, 86400);
    }
    async clearUploadProgress(uploadId) {
        await this.del(`upload:${uploadId}`);
    }
};
exports.RedisService = RedisService;
exports.RedisService = RedisService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], RedisService);
//# sourceMappingURL=redis.service.js.map