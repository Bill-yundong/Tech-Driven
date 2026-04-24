import {
  Controller,
  Get,
  Delete,
  Param,
  Query,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { FileService } from './file.service';
import { MinioService } from '../minio/minio.service';

@ApiTags('文件管理')
@Controller('files')
export class FileController {
  constructor(
    private readonly fileService: FileService,
    private readonly minioService: MinioService,
  ) {}

  @Get()
  @ApiOperation({ summary: '获取文件列表' })
  @ApiQuery({ name: 'prefix', required: false, description: '路径前缀' })
  async getFileList(@Query('prefix') prefix?: string) {
    const files = await this.fileService.getFileList(prefix);
    return {
      success: true,
      data: files,
    };
  }

  @Get(':objectName/info')
  @ApiOperation({ summary: '获取文件信息' })
  @ApiParam({ name: 'objectName', description: '文件对象名' })
  async getFileInfo(@Param('objectName') objectName: string) {
    const fileInfo = await this.fileService.getFileInfo(objectName);
    return {
      success: true,
      data: fileInfo,
    };
  }

  @Get(':objectName/url')
  @ApiOperation({ summary: '获取文件访问URL' })
  @ApiParam({ name: 'objectName', description: '文件对象名' })
  @ApiQuery({ name: 'expires', required: false, description: '过期时间（秒）' })
  async getFileUrl(
    @Param('objectName') objectName: string,
    @Query('expires') expires?: string,
  ) {
    const expiresSeconds = expires ? parseInt(expires, 10) : 604800;
    const url = await this.fileService.getFileUrl(objectName, expiresSeconds);
    return {
      success: true,
      data: { url },
    };
  }

  @Get(':objectName/download')
  @ApiOperation({ summary: '下载文件' })
  @ApiParam({ name: 'objectName', description: '文件对象名' })
  async downloadFile(
    @Param('objectName') objectName: string,
    @Res() res: Response,
  ) {
    const stream = await this.minioService.getObject(objectName);
    const stat = await this.minioService.statObject(objectName);
    const fileName = objectName.split('/').pop() || objectName;

    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    res.setHeader('Content-Type', stat.metaData?.['content-type'] || 'application/octet-stream');
    res.setHeader('Content-Length', stat.size);

    stream.pipe(res);
  }

  @Delete(':objectName')
  @ApiOperation({ summary: '删除文件' })
  @ApiParam({ name: 'objectName', description: '文件对象名' })
  async deleteFile(@Param('objectName') objectName: string) {
    await this.fileService.deleteFile(objectName);
    return {
      success: true,
      message: '文件已删除',
    };
  }
}
