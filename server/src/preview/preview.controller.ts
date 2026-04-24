import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { PreviewService, FileType } from './preview.service';

@ApiTags('文件预览')
@Controller('preview')
export class PreviewController {
  constructor(private readonly previewService: PreviewService) {}

  @Get('types')
  @ApiOperation({ summary: '获取支持的预览类型' })
  getSupportedPreviewTypes() {
    const types = this.previewService.getSupportedPreviewTypes();
    return {
      success: true,
      data: types,
    };
  }

  @Get(':objectName')
  @ApiOperation({ summary: '获取文件预览信息' })
  @ApiParam({ name: 'objectName', description: '文件对象名' })
  async getPreviewInfo(@Param('objectName') objectName: string) {
    const info = await this.previewService.getPreviewInfo(objectName);
    return {
      success: true,
      data: info,
    };
  }

  @Get('type/:fileName')
  @ApiOperation({ summary: '根据文件名判断文件类型' })
  @ApiParam({ name: 'fileName', description: '文件名' })
  @ApiQuery({ name: 'mimeType', required: false, description: 'MIME 类型' })
  getFileType(
    @Param('fileName') fileName: string,
    @Query('mimeType') mimeType?: string,
  ) {
    const fileType = this.previewService.getFileType(fileName, mimeType);
    return {
      success: true,
      data: { fileType },
    };
  }
}
