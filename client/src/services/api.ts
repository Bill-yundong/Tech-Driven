import axios, { AxiosInstance } from 'axios'
import type {
  ApiResponse,
  FileInfo,
  UploadFileInfo,
  CheckFastUploadResult,
  UploadProgress,
  CompleteUploadResult,
  PreviewInfo,
  FileType,
} from '@/types'

const apiClient: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 300000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const fileApi = {
  async getFileList(prefix?: string): Promise<ApiResponse<FileInfo[]>> {
    const response = await apiClient.get('/files', { params: { prefix } })
    return response.data
  },

  async getFileInfo(objectName: string): Promise<ApiResponse<FileInfo>> {
    const response = await apiClient.get(`/files/${encodeURIComponent(objectName)}/info`)
    return response.data
  },

  async getFileUrl(objectName: string, expires?: number): Promise<ApiResponse<{ url: string }>> {
    const response = await apiClient.get(`/files/${encodeURIComponent(objectName)}/url`, {
      params: { expires },
    })
    return response.data
  },

  async deleteFile(objectName: string): Promise<ApiResponse> {
    const response = await apiClient.delete(`/files/${encodeURIComponent(objectName)}`)
    return response.data
  },
}

export const uploadApi = {
  async checkFastUpload(
    fileHash: string,
    fileName: string,
  ): Promise<ApiResponse<CheckFastUploadResult>> {
    const response = await apiClient.post('/upload/check-fast-upload', {
      fileHash,
      fileName,
    })
    return response.data
  },

  async initUpload(params: {
    fileName: string
    fileSize: number
    fileHash: string
    mimeType?: string
  }): Promise<ApiResponse<UploadFileInfo>> {
    const response = await apiClient.post('/upload/init', params)
    return response.data
  },

  async uploadChunk(
    uploadId: string,
    chunkIndex: number,
    chunkData: Blob,
    onUploadProgress?: (progressEvent: { loaded: number; total: number }) => void,
  ): Promise<ApiResponse> {
    const formData = new FormData()
    formData.append('chunk', chunkData)

    const response = await apiClient.post(
      `/upload/chunk/${uploadId}/${chunkIndex}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress,
      },
    )
    return response.data
  },

  async getUploadProgress(uploadId: string): Promise<ApiResponse<UploadProgress>> {
    const response = await apiClient.get(`/upload/progress/${uploadId}`)
    return response.data
  },

  async completeUpload(uploadId: string): Promise<ApiResponse<CompleteUploadResult>> {
    const response = await apiClient.post(`/upload/complete/${uploadId}`)
    return response.data
  },

  async cancelUpload(uploadId: string): Promise<ApiResponse> {
    const response = await apiClient.delete(`/upload/${uploadId}`)
    return response.data
  },
}

export const previewApi = {
  async getSupportedTypes(): Promise<
    ApiResponse<
      {
        type: FileType
        description: string
        extensions: string[]
      }[]
    >
  > {
    const response = await apiClient.get('/preview/types')
    return response.data
  },

  async getPreviewInfo(objectName: string): Promise<ApiResponse<PreviewInfo>> {
    const response = await apiClient.get(`/preview/${encodeURIComponent(objectName)}`)
    return response.data
  },

  async getFileType(fileName: string, mimeType?: string): Promise<ApiResponse<{ fileType: FileType }>> {
    const response = await apiClient.get(`/preview/type/${encodeURIComponent(fileName)}`, {
      params: { mimeType },
    })
    return response.data
  },
}

export default apiClient
