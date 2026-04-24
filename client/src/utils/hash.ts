import type { HashWorkerMessage } from '@/types'

const CHUNK_SIZE = 5 * 1024 * 1024

export async function calculateFileHash(
  file: File,
  chunkSize: number = CHUNK_SIZE,
  onProgress?: (progress: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/hash.worker.ts', import.meta.url), {
      type: 'module',
    })

    worker.onmessage = (e: MessageEvent<HashWorkerMessage>) => {
      const message = e.data

      switch (message.type) {
        case 'progress':
          if (onProgress && message.progress !== undefined) {
            onProgress(message.progress)
          }
          break
        case 'complete':
          worker.terminate()
          if (message.hash) {
            resolve(message.hash)
          } else {
            reject(new Error('哈希计算失败'))
          }
          break
        case 'error':
          worker.terminate()
          reject(new Error(message.error || '哈希计算失败'))
          break
      }
    }

    worker.onerror = (error) => {
      worker.terminate()
      reject(new Error(`Worker 错误: ${error.message}`))
    }

    worker.postMessage({
      type: 'start',
      file,
      chunkSize,
    } as HashWorkerMessage)
  })
}

export async function calculateFileHashWithoutWorker(
  file: File,
  chunkSize: number = CHUNK_SIZE,
  onProgress?: (progress: number) => void,
): Promise<string> {
  const SparkMD5 = (await import('spark-md5')).default
  const totalChunks = Math.ceil(file.size / chunkSize)
  const spark = new SparkMD5.ArrayBuffer()

  for (let currentChunk = 0; currentChunk < totalChunks; currentChunk++) {
    const start = currentChunk * chunkSize
    const end = Math.min(start + chunkSize, file.size)
    const chunk = file.slice(start, end)

    const arrayBuffer = await chunk.arrayBuffer()
    spark.append(arrayBuffer)

    const progress = Math.round(((currentChunk + 1) / totalChunks) * 100)
    if (onProgress) {
      onProgress(progress)
    }

    await new Promise((resolve) => setTimeout(resolve, 0))
  }

  return spark.end()
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'

  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function generateFileHashCacheKey(fileName: string, fileSize: number, lastModified: number): string {
  return `file_hash_${fileName}_${fileSize}_${lastModified}`
}
