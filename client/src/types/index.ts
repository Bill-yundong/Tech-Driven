export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
}

export interface FileInfo {
  objectName: string
  fileName: string
  size: number
  lastModified: string
  contentType: string
  url: string
}

export interface UploadFileInfo {
  fileName: string
  fileSize: number
  fileHash: string
  mimeType: string
  totalChunks: number
  uploadId: string
}

export interface CheckFastUploadResult {
  canFastUpload: boolean
  existingUrl?: string
}

export interface UploadProgress {
  uploadedChunks: number[]
  totalChunks: number
  progress: number
}

export interface CompleteUploadResult {
  fileUrl: string
  fileName: string
  fileSize: number
}

export type FileType = 'pdf' | 'video' | 'image' | 'office' | 'other'

export interface PreviewInfo {
  fileType: FileType
  url: string
  fileName: string
  canPreview: boolean
}

export interface UploadTask {
  id: string
  file: File
  fileHash?: string
  uploadId?: string
  totalChunks: number
  uploadedChunks: number[]
  progress: number
  status: 'pending' | 'hashing' | 'preparing' | 'uploading' | 'paused' | 'fast-upload' | 'completed' | 'error'
  error?: string
  speed?: string
  remainingTime?: string
}

export interface HashWorkerMessage {
  type: 'start' | 'progress' | 'complete' | 'error'
  file?: File
  chunkSize?: number
  progress?: number
  hash?: string
  error?: string
}
