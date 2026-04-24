import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private redisClient: Redis;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const host = this.configService.get<string>('REDIS_HOST', 'localhost');
    const portStr = this.configService.get<string>('REDIS_PORT', '6379');
    const password = this.configService.get<string>('REDIS_PASSWORD', '');

    this.redisClient = new Redis({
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

  getClient(): Redis {
    return this.redisClient;
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (ttl) {
      await this.redisClient.set(key, value, 'EX', ttl);
    } else {
      await this.redisClient.set(key, value);
    }
  }

  async get(key: string): Promise<string | null> {
    return this.redisClient.get(key);
  }

  async del(key: string): Promise<void> {
    await this.redisClient.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.redisClient.exists(key);
    return result === 1;
  }

  async hset(key: string, field: string, value: string): Promise<void> {
    await this.redisClient.hset(key, field, value);
  }

  async hget(key: string, field: string): Promise<string | null> {
    return this.redisClient.hget(key, field);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return this.redisClient.hgetall(key);
  }

  async hdel(key: string, field: string): Promise<void> {
    await this.redisClient.hdel(key, field);
  }

  async sadd(key: string, ...members: string[]): Promise<void> {
    await this.redisClient.sadd(key, ...members);
  }

  async smembers(key: string): Promise<string[]> {
    return this.redisClient.smembers(key);
  }

  async sismember(key: string, member: string): Promise<boolean> {
    const result = await this.redisClient.sismember(key, member);
    return result === 1;
  }

  async expire(key: string, seconds: number): Promise<void> {
    await this.redisClient.expire(key, seconds);
  }

  async ttl(key: string): Promise<number> {
    return this.redisClient.ttl(key);
  }

  async incr(key: string): Promise<number> {
    return this.redisClient.incr(key);
  }

  async decr(key: string): Promise<number> {
    return this.redisClient.decr(key);
  }

  async checkFileByHash(fileHash: string): Promise<{ exists: boolean; objectName?: string }> {
    const objectName = await this.get(`file:hash:${fileHash}`);
    return {
      exists: !!objectName,
      objectName: objectName || undefined,
    };
  }

  async storeFileHash(fileHash: string, objectName: string, ttl?: number): Promise<void> {
    await this.set(`file:hash:${fileHash}`, objectName, ttl);
  }

  async getUploadProgress(uploadId: string): Promise<{ uploadedChunks: number[]; totalChunks: number }> {
    const data = await this.hgetall(`upload:${uploadId}`);
    if (!data || Object.keys(data).length === 0) {
      return { uploadedChunks: [], totalChunks: 0 };
    }

    const uploadedChunks: number[] = [];
    let totalChunks = 0;

    for (const [key, value] of Object.entries(data)) {
      if (key === 'totalChunks') {
        totalChunks = parseInt(value, 10);
      } else if (key.startsWith('chunk:')) {
        const chunkIndex = parseInt(key.replace('chunk:', ''), 10);
        if (value === 'true') {
          uploadedChunks.push(chunkIndex);
        }
      }
    }

    return { uploadedChunks, totalChunks };
  }

  async storeUploadProgress(
    uploadId: string,
    chunkIndex: number,
    totalChunks?: number,
  ): Promise<void> {
    if (totalChunks !== undefined) {
      await this.hset(`upload:${uploadId}`, 'totalChunks', totalChunks.toString());
    }
    await this.hset(`upload:${uploadId}`, `chunk:${chunkIndex}`, 'true');
    await this.expire(`upload:${uploadId}`, 86400);
  }

  async clearUploadProgress(uploadId: string): Promise<void> {
    await this.del(`upload:${uploadId}`);
  }
}
