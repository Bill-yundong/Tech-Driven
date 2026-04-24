import { Injectable, NotFoundException } from '@nestjs/common';
import { MinioService } from '../minio/minio.service';
import { RedisService } from '../redis/redis.service';

export interface FileInfo {
  objectName: string;
  fileName: string;
  size: number;
  lastModified: Date;
  contentType: string;
  url: string;
}

@Injectable()
export class FileService {
  constructor(
    private minioService: MinioService,
    private redisService: RedisService,
  ) {}

  async getFileList(prefix?: string): Promise<FileInfo[]> {
    const objects = await this.minioService.listObjects(prefix, true);
    
    const fileList: FileInfo[] = [];
    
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
        } catch (error) {
          console.warn(`获取文件信息失败: ${obj.name}`, error);
        }
      }
    }
    
    return fileList.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());
  }

  async getFileInfo(objectName: string): Promise<FileInfo> {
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
    } catch (error) {
      throw new NotFoundException('文件不存在');
    }
  }

  async deleteFile(objectName: string): Promise<void> {
    try {
      await this.minioService.removeObject(objectName);
    } catch (error) {
      throw new NotFoundException('文件不存在');
    }
  }

  async getFileUrl(objectName: string, expires: number = 604800): Promise<string> {
    try {
      return await this.minioService.getObjectUrl(objectName, expires);
    } catch (error) {
      throw new NotFoundException('文件不存在');
    }
  }
}
