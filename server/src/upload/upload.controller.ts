import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { UploadService } from './upload.service';
import { IsString, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

class InitUploadDto {
  @IsString()
  fileName: string;

  @Type(() => Number)
  @IsNumber()
  fileSize: number;

  @IsString()
  fileHash: string;

  @IsString()
  @IsOptional()
  mimeType?: string;
}

class CheckFastUploadDto {
  @IsString()
  fileHash: string;

  @IsString()
  fileName: string;
}

@ApiTags('文件上传')
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('check-fast-upload')
  @ApiOperation({ summary: '检查是否可以秒传' })
  async checkFastUpload(@Body() checkDto: CheckFastUploadDto) {
    const result = await this.uploadService.checkFastUpload(
      checkDto.fileHash,
      checkDto.fileName,
    );
    return {
      success: true,
      data: result,
    };
  }

  @Post('init')
  @ApiOperation({ summary: '初始化分片上传' })
  async initUpload(@Body() initDto: InitUploadDto) {
    const result = await this.uploadService.initUpload({
      fileName: initDto.fileName,
      fileSize: initDto.fileSize,
      fileHash: initDto.fileHash,
      mimeType: initDto.mimeType || 'application/octet-stream',
    });
    return {
      success: true,
      data: result,
    };
  }

  @Post('chunk/:uploadId/:chunkIndex')
  @ApiOperation({ summary: '上传分片' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('chunk'))
  async uploadChunk(
    @Param('uploadId') uploadId: string,
    @Param('chunkIndex') chunkIndex: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('请选择要上传的分片');
    }

    const result = await this.uploadService.uploadChunk(
      uploadId,
      parseInt(chunkIndex, 10),
      file.buffer,
    );
    return {
      success: true,
      data: result,
    };
  }

  @Get('progress/:uploadId')
  @ApiOperation({ summary: '获取上传进度' })
  async getUploadProgress(@Param('uploadId') uploadId: string) {
    const result = await this.uploadService.getUploadProgress(uploadId);
    return {
      success: true,
      data: result,
    };
  }

  @Post('complete/:uploadId')
  @ApiOperation({ summary: '完成上传（合并分片）' })
  async completeUpload(@Param('uploadId') uploadId: string) {
    const result = await this.uploadService.completeUpload(uploadId);
    return {
      success: true,
      data: result,
    };
  }

  @Delete(':uploadId')
  @ApiOperation({ summary: '取消上传' })
  async cancelUpload(@Param('uploadId') uploadId: string) {
    await this.uploadService.cancelUpload(uploadId);
    return {
      success: true,
      message: '上传已取消',
    };
  }
}
