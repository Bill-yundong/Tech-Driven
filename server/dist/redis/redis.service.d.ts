import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
export declare class RedisService implements OnModuleInit, OnModuleDestroy {
    private configService;
    private redisClient;
    constructor(configService: ConfigService);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    getClient(): Redis;
    set(key: string, value: string, ttl?: number): Promise<void>;
    get(key: string): Promise<string | null>;
    del(key: string): Promise<void>;
    exists(key: string): Promise<boolean>;
    hset(key: string, field: string, value: string): Promise<void>;
    hget(key: string, field: string): Promise<string | null>;
    hgetall(key: string): Promise<Record<string, string>>;
    hdel(key: string, field: string): Promise<void>;
    sadd(key: string, ...members: string[]): Promise<void>;
    smembers(key: string): Promise<string[]>;
    sismember(key: string, member: string): Promise<boolean>;
    expire(key: string, seconds: number): Promise<void>;
    ttl(key: string): Promise<number>;
    incr(key: string): Promise<number>;
    decr(key: string): Promise<number>;
    checkFileByHash(fileHash: string): Promise<{
        exists: boolean;
        objectName?: string;
    }>;
    storeFileHash(fileHash: string, objectName: string, ttl?: number): Promise<void>;
    getUploadProgress(uploadId: string): Promise<{
        uploadedChunks: number[];
        totalChunks: number;
    }>;
    storeUploadProgress(uploadId: string, chunkIndex: number, totalChunks?: number): Promise<void>;
    clearUploadProgress(uploadId: string): Promise<void>;
}
