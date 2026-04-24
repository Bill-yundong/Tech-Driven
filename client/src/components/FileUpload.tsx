import { useState, useCallback, useRef } from 'react'
import { Upload, message, List, Progress, Button, Space, Tag } from 'antd'
import {
  UploadOutlined,
  CloudUploadOutlined,
  PauseOutlined,
  PlayCircleOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import type { UploadProps, UploadFile } from 'antd/es/upload/interface'
import { uploadApi } from '@/services/api'
import { calculateFileHash, formatFileSize } from '@/utils/hash'
import type { UploadTask } from '@/types'

const CHUNK_SIZE = 5 * 1024 * 1024
const CONCURRENT_UPLOADS = 3

interface FileUploadProps {
  onUploadComplete?: () => void
}

export default function FileUpload({ onUploadComplete }: FileUploadProps) {
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [uploadTasks, setUploadTasks] = useState<Map<string, UploadTask>>(new Map())
  const [messageApi, contextHolder] = message.useMessage()
  const abortControllerRef = useRef<Map<string, AbortController>>(new Map())

  const createUploadTask = (file: File): UploadTask => {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE)
    return {
      id: `${file.name}-${Date.now()}`,
      file,
      totalChunks,
      uploadedChunks: [],
      progress: 0,
      status: 'pending',
    }
  }

  const uploadChunk = useCallback(
    async (
      task: UploadTask,
      chunkIndex: number,
      onProgress: (loaded: number) => void,
    ): Promise<boolean> => {
      if (!task.uploadId) return false

      const start = chunkIndex * CHUNK_SIZE
      const end = Math.min(start + CHUNK_SIZE, task.file.size)
      const chunk = task.file.slice(start, end)

      try {
        const response = await uploadApi.uploadChunk(
          task.uploadId,
          chunkIndex,
          chunk,
          (progressEvent) => {
            onProgress(start + progressEvent.loaded)
          },
        )
        return response.success
      } catch (error) {
        console.error(`分片 ${chunkIndex} 上传失败:`, error)
        return false
      }
    },
    [],
  )

  const uploadFile = useCallback(
    async (task: UploadTask) => {
      const updateTask = (updates: Partial<UploadTask>) => {
        setUploadTasks((prev) => {
          const newMap = new Map(prev)
          const existing = newMap.get(task.id)
          if (existing) {
            newMap.set(task.id, { ...existing, ...updates })
          }
          return newMap
        })
      }

      updateTask({ status: 'hashing' })

      let fileHash: string
      try {
        fileHash = await calculateFileHash(task.file, CHUNK_SIZE, (progress) => {
          updateTask({ progress })
        })
      } catch (error) {
        updateTask({ status: 'error', error: '哈希计算失败' })
        messageApi.error(`${task.file.name} 哈希计算失败`)
        return
      }

      updateTask({ fileHash })

      updateTask({ status: 'preparing' })

      try {
        const fastUploadResult = await uploadApi.checkFastUpload(fileHash, task.file.name)
        if (fastUploadResult.success && fastUploadResult.data?.canFastUpload) {
          updateTask({ status: 'fast-upload', progress: 100 })
          messageApi.success(`${task.file.name} 秒传成功！`)
          
          setFileList((prev) =>
            prev.map((f) =>
              f.uid === task.id
                ? {
                    ...f,
                    status: 'done' as const,
                    percent: 100,
                  }
                : f,
            ),
          )
          
          onUploadComplete?.()
          return
        }
      } catch (error) {
        console.log('秒传检查失败或文件不存在，继续正常上传')
      }

      try {
        const initResult = await uploadApi.initUpload({
          fileName: task.file.name,
          fileSize: task.file.size,
          fileHash,
          mimeType: task.file.type,
        })

        if (!initResult.success || !initResult.data) {
          throw new Error('初始化上传失败')
        }

        const uploadId = initResult.data.uploadId
        updateTask({ uploadId, status: 'uploading', totalChunks: initResult.data.totalChunks })

        const uploadedChunks = new Set<number>()
        const abortController = new AbortController()
        abortControllerRef.current.set(task.id, abortController)

        let uploadedBytes = 0
        const chunkBytes = new Map<number, number>()

        const uploadNextChunk = async (): Promise<void> => {
          for (let i = 0; i < task.totalChunks; i++) {
            if (uploadedChunks.has(i)) continue
            if (abortController.signal.aborted) return

            const success = await uploadChunk(task, i, (loaded) => {
              chunkBytes.set(i, loaded)
              const totalUploaded = Array.from(chunkBytes.values()).reduce((a, b) => a + b, 0)
              const progress = Math.round((totalUploaded / task.file.size) * 100)
              updateTask({ progress })
              
              setFileList((prev) =>
                prev.map((f) =>
                  f.uid === task.id ? { ...f, percent: progress } : f,
                ),
              )
            })

            if (success) {
              uploadedChunks.add(i)
              uploadedBytes += Math.min(CHUNK_SIZE, task.file.size - i * CHUNK_SIZE)
              
              const progress = Math.round((uploadedChunks.size / task.totalChunks) * 100)
              updateTask({
                uploadedChunks: Array.from(uploadedChunks),
                progress,
              })
              
              setFileList((prev) =>
                prev.map((f) =>
                  f.uid === task.id ? { ...f, percent: progress } : f,
                ),
              )
            } else {
              throw new Error(`分片 ${i} 上传失败`)
            }
          }
        }

        const workers: Promise<void>[] = []
        for (let i = 0; i < CONCURRENT_UPLOADS; i++) {
          workers.push(uploadNextChunk())
        }

        await Promise.all(workers)

        if (abortController.signal.aborted) {
          updateTask({ status: 'paused' })
          return
        }

        updateTask({ progress: 100 })
        setFileList((prev) =>
          prev.map((f) =>
            f.uid === task.id ? { ...f, percent: 100 } : f,
          ),
        )

        const completeResult = await uploadApi.completeUpload(uploadId)
        if (completeResult.success) {
          updateTask({ status: 'completed' })
          setFileList((prev) =>
            prev.map((f) =>
              f.uid === task.id
                ? {
                    ...f,
                    status: 'done' as const,
                    percent: 100,
                    response: completeResult.data,
                  }
                : f,
            ),
          )
          messageApi.success(`${task.file.name} 上传成功！`)
          onUploadComplete?.()
        } else {
          throw new Error('完成上传失败')
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '上传失败'
        updateTask({ status: 'error', error: errorMessage })
        setFileList((prev) =>
          prev.map((f) =>
            f.uid === task.id
              ? { ...f, status: 'error' as const, response: error }
              : f,
          ),
        )
        messageApi.error(`${task.file.name} 上传失败: ${errorMessage}`)
      }
    },
    [uploadChunk, messageApi, onUploadComplete],
  )

  const props: UploadProps = {
    multiple: true,
    showUploadList: false,
    beforeUpload: (file) => {
      const task = createUploadTask(file as File)
      
      setUploadTasks((prev) => {
        const newMap = new Map(prev)
        newMap.set(task.id, task)
        return newMap
      })

      const uploadFileItem: UploadFile = {
        uid: task.id,
        name: file.name,
        size: file.size,
        status: 'uploading',
        percent: 0,
      }

      setFileList((prev) => [...prev, uploadFileItem])

      uploadFile(task)

      return false
    },
  }

  const getStatusIcon = (task: UploadTask) => {
    switch (task.status) {
      case 'hashing':
        return <CloudUploadOutlined spin style={{ color: '#1890ff' }} />
      case 'preparing':
      case 'uploading':
        return <UploadOutlined spin style={{ color: '#1890ff' }} />
      case 'paused':
        return <PauseOutlined style={{ color: '#faad14' }} />
      case 'fast-upload':
      case 'completed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />
      case 'error':
        return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
      default:
        return <UploadOutlined />
    }
  }

  const getStatusTag = (task: UploadTask) => {
    switch (task.status) {
      case 'hashing':
        return <Tag color="processing">计算哈希...</Tag>
      case 'preparing':
        return <Tag color="processing">准备上传...</Tag>
      case 'uploading':
        return <Tag color="processing">上传中...</Tag>
      case 'paused':
        return <Tag color="warning">已暂停</Tag>
      case 'fast-upload':
        return <Tag color="success">秒传成功</Tag>
      case 'completed':
        return <Tag color="success">上传完成</Tag>
      case 'error':
        return <Tag color="error">上传失败</Tag>
      default:
        return <Tag>等待中</Tag>
    }
  }

  const handlePause = (taskId: string) => {
    const controller = abortControllerRef.current.get(taskId)
    if (controller) {
      controller.abort()
    }
  }

  const handleRetry = (taskId: string) => {
    const task = uploadTasks.get(taskId)
    if (task) {
      const updatedTask: UploadTask = {
        ...task,
        status: 'pending',
        progress: 0,
        uploadedChunks: [],
        error: undefined,
      }
      setUploadTasks((prev) => {
        const newMap = new Map(prev)
        newMap.set(taskId, updatedTask)
        return newMap
      })
      uploadFile(updatedTask)
    }
  }

  const handleRemove = (taskId: string) => {
    const task = uploadTasks.get(taskId)
    if (task?.uploadId) {
      uploadApi.cancelUpload(task.uploadId).catch(console.error)
    }

    const controller = abortControllerRef.current.get(taskId)
    if (controller) {
      controller.abort()
    }

    abortControllerRef.current.delete(taskId)
    setUploadTasks((prev) => {
      const newMap = new Map(prev)
      newMap.delete(taskId)
      return newMap
    })
    setFileList((prev) => prev.filter((f) => f.uid !== taskId))
  }

  return (
    <>
      {contextHolder}
      <Upload.Dragger {...props}>
        <p className="ant-upload-drag-icon">
          <CloudUploadOutlined style={{ fontSize: 48, color: '#1890ff' }} />
        </p>
        <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
        <p className="ant-upload-hint">
          支持大文件分片上传、断点续传、秒传功能，单个文件最大支持 10GB
        </p>
      </Upload.Dragger>

      {uploadTasks.size > 0 && (
        <List
          style={{ marginTop: 16 }}
          dataSource={Array.from(uploadTasks.values())}
          renderItem={(task) => (
            <List.Item
              actions={[
                task.status === 'uploading' || task.status === 'hashing' ? (
                  <Button
                    key="pause"
                    icon={<PauseOutlined />}
                    size="small"
                    onClick={() => handlePause(task.id)}
                  >
                    暂停
                  </Button>
                ) : null,
                task.status === 'paused' || task.status === 'error' ? (
                  <Button
                    key="retry"
                    icon={<ReloadOutlined />}
                    size="small"
                    type="primary"
                    onClick={() => handleRetry(task.id)}
                  >
                    继续
                  </Button>
                ) : null,
                <Button
                  key="remove"
                  icon={<DeleteOutlined />}
                  size="small"
                  danger
                  onClick={() => handleRemove(task.id)}
                >
                  删除
                </Button>,
              ].filter(Boolean)}
            >
              <List.Item.Meta
                avatar={getStatusIcon(task)}
                title={
                  <Space>
                    <span>{task.file.name}</span>
                    {getStatusTag(task)}
                  </Space>
                }
                description={
                  <div style={{ marginTop: 8 }}>
                    <div style={{ marginBottom: 4, color: '#666', fontSize: 12 }}>
                      {formatFileSize(task.file.size)} | {task.totalChunks} 个分片 | 已上传{' '}
                      {task.uploadedChunks.length}/{task.totalChunks}
                    </div>
                    <Progress
                      percent={task.progress}
                      size="small"
                      status={
                        task.status === 'error'
                          ? 'exception'
                          : task.status === 'completed' || task.status === 'fast-upload'
                          ? 'success'
                          : 'active'
                      }
                    />
                    {task.error && <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 4 }}>{task.error}</div>}
                  </div>
                }
              />
            </List.Item>
          )}
        />
      )}
    </>
  )
}
