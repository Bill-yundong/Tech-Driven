import { Injectable, BadRequestException } from '@nestjs/common';
import { MinioService } from '../minio/minio.service';

export type FileType = 'pdf' | 'video' | 'image' | 'office' | 'other';

@Injectable()
export class PreviewService {
  constructor(private minioService: MinioService) {}

  getFileType(fileName: string, mimeType?: string): FileType {
    if (mimeType) {
      if (mimeType === 'application/pdf') return 'pdf';
      if (mimeType.startsWith('video/')) return 'video';
      if (mimeType.startsWith('image/')) return 'image';
      if (
        mimeType.includes('word') ||
        mimeType.includes('excel') ||
        mimeType.includes('powerpoint') ||
        mimeType.includes('officedocument')
      ) {
        return 'office';
      }
    }

    const ext = fileName.split('.').pop()?.toLowerCase() || '';

    if (ext === 'pdf') return 'pdf';

    const videoExtensions = ['mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv', 'flv', 'wmv'];
    if (videoExtensions.includes(ext)) return 'video';

    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico'];
    if (imageExtensions.includes(ext)) return 'image';

    const officeExtensions = [
      'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
      'odt', 'ods', 'odp', 'rtf', 'txt'
    ];
    if (officeExtensions.includes(ext)) return 'office';

    return 'other';
  }

  async getPreviewInfo(objectName: string): Promise<{
    fileType: FileType;
    url: string;
    fileName: string;
    canPreview: boolean;
  }> {
    const fileName = objectName.split('/').pop() || objectName;
    
    try {
      const stat = await this.minioService.statObject(objectName);
      const url = await this.minioService.getObjectUrl(objectName);
      const fileType = this.getFileType(fileName, stat.metaData?.['content-type']);
      
      const canPreview = ['pdf', 'video', 'image'].includes(fileType);
      
      return {
        fileType,
        url,
        fileName,
        canPreview,
      };
    } catch (error) {
      throw new BadRequestException('文件不存在');
    }
  }

  getSupportedPreviewTypes(): { type: FileType; description: string; extensions: string[] }[] {
    return [
      {
        type: 'pdf',
        description: 'PDF 文档',
        extensions: ['pdf'],
      },
      {
        type: 'video',
        description: '视频文件',
        extensions: ['mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv'],
      },
      {
        type: 'image',
        description: '图片文件',
        extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'],
      },
      {
        type: 'office',
        description: 'Office 文档（需第三方服务）',
        extensions: ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp'],
      },
    ];
  }
}
