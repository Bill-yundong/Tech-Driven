import SparkMD5 from 'spark-md5'

interface WorkerMessage {
  type: 'start' | 'progress' | 'complete' | 'error'
  file?: File
  chunkSize?: number
  progress?: number
  hash?: string
  error?: string
}

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  if (e.data.type === 'start') {
    const file = e.data.file
    const chunkSize = e.data.chunkSize || 5 * 1024 * 1024

    if (!file) {
      self.postMessage({
        type: 'error',
        error: '未提供文件',
      } as WorkerMessage)
      return
    }

    calculateHash(file, chunkSize)
  }
}

async function calculateHash(file: File, chunkSize: number): Promise<void> {
  const totalChunks = Math.ceil(file.size / chunkSize)
  const spark = new SparkMD5.ArrayBuffer()
  const fileReader = new FileReader()

  let currentChunk = 0

  const loadNext = () => {
    const start = currentChunk * chunkSize
    const end = Math.min(start + chunkSize, file.size)
    fileReader.readAsArrayBuffer(file.slice(start, end))
  }

  fileReader.onload = (e) => {
    spark.append(e.target?.result as ArrayBuffer)
    currentChunk++

    const progress = Math.round((currentChunk / totalChunks) * 100)
    self.postMessage({
      type: 'progress',
      progress,
    } as WorkerMessage)

    if (currentChunk < totalChunks) {
      loadNext()
    } else {
      const hash = spark.end()
      self.postMessage({
        type: 'complete',
        hash,
      } as WorkerMessage)
    }
  }

  fileReader.onerror = () => {
    self.postMessage({
      type: 'error',
      error: '文件读取失败',
    } as WorkerMessage)
  }

  loadNext()
}

export {}
