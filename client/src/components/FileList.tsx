import { useState, useEffect, useCallback } from 'react'
import {
  Table,
  Button,
  Space,
  Tag,
  Modal,
  message,
  Popconfirm,
  Empty,
  Spin,
} from 'antd'
import {
  EyeOutlined,
  DownloadOutlined,
  DeleteOutlined,
  FileTextOutlined,
  FileOutlined,
  FilePdfOutlined,
  VideoCameraOutlined,
  PictureOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FilePptOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import type { TableProps } from 'antd/es/table'
import { fileApi, previewApi } from '@/services/api'
import { formatFileSize } from '@/utils/hash'
import type { FileInfo, FileType, PreviewInfo } from '@/types'

interface FileListProps {
  refreshKey?: number
}

export default function FileList({ refreshKey }: FileListProps) {
  const [files, setFiles] = useState<FileInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [previewVisible, setPreviewVisible] = useState(false)
  const [previewInfo, setPreviewInfo] = useState<PreviewInfo | null>(null)
  const [messageApi, contextHolder] = message.useMessage()

  const fetchFileList = useCallback(async () => {
    setLoading(true)
    try {
      const result = await fileApi.getFileList()
      if (result.success && result.data) {
        setFiles(result.data)
      }
    } catch (error) {
      console.error('获取文件列表失败:', error)
      messageApi.error('获取文件列表失败')
    } finally {
      setLoading(false)
    }
  }, [messageApi])

  useEffect(() => {
    fetchFileList()
  }, [fetchFileList, refreshKey])

  const getFileIcon = (fileName: string, contentType?: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || ''

    if (contentType?.startsWith('image/')) {
      return <PictureOutlined style={{ fontSize: 24, color: '#1890ff' }} />
    }
    if (contentType?.startsWith('video/')) {
      return <VideoCameraOutlined style={{ fontSize: 24, color: '#722ed1' }} />
    }
    if (contentType === 'application/pdf') {
      return <FilePdfOutlined style={{ fontSize: 24, color: '#ff4d4f' }} />
    }

    switch (ext) {
      case 'pdf':
        return <FilePdfOutlined style={{ fontSize: 24, color: '#ff4d4f' }} />
      case 'mp4':
      case 'webm':
      case 'ogg':
      case 'mov':
      case 'avi':
      case 'mkv':
        return <VideoCameraOutlined style={{ fontSize: 24, color: '#722ed1' }} />
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'webp':
      case 'bmp':
      case 'svg':
        return <PictureOutlined style={{ fontSize: 24, color: '#1890ff' }} />
      case 'doc':
      case 'docx':
      case 'odt':
        return <FileWordOutlined style={{ fontSize: 24, color: '#2f54eb' }} />
      case 'xls':
      case 'xlsx':
      case 'ods':
        return <FileExcelOutlined style={{ fontSize: 24, color: '#52c41a' }} />
      case 'ppt':
      case 'pptx':
      case 'odp':
        return <FilePptOutlined style={{ fontSize: 24, color: '#fa8c16' }} />
      case 'txt':
      case 'rtf':
        return <FileTextOutlined style={{ fontSize: 24, color: '#666' }} />
      default:
        return <FileOutlined style={{ fontSize: 24, color: '#999' }} />
    }
  }

  const getFileTypeTag = (fileName: string, contentType?: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || ''

    if (contentType?.startsWith('image/')) {
      return <Tag color="blue">图片</Tag>
    }
    if (contentType?.startsWith('video/')) {
      return <Tag color="purple">视频</Tag>
    }
    if (contentType === 'application/pdf') {
      return <Tag color="red">PDF</Tag>
    }

    switch (ext) {
      case 'pdf':
        return <Tag color="red">PDF</Tag>
      case 'mp4':
      case 'webm':
      case 'ogg':
      case 'mov':
      case 'avi':
      case 'mkv':
        return <Tag color="purple">视频</Tag>
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'webp':
      case 'bmp':
      case 'svg':
        return <Tag color="blue">图片</Tag>
      case 'doc':
      case 'docx':
      case 'odt':
        return <Tag color="geekblue">文档</Tag>
      case 'xls':
      case 'xlsx':
      case 'ods':
        return <Tag color="green">表格</Tag>
      case 'ppt':
      case 'pptx':
      case 'odp':
        return <Tag color="orange">演示</Tag>
      case 'txt':
      case 'rtf':
        return <Tag color="default">文本</Tag>
      default:
        return <Tag>其他</Tag>
    }
  }

  const handlePreview = async (file: FileInfo) => {
    try {
      const result = await previewApi.getPreviewInfo(file.objectName)
      if (result.success && result.data) {
        setPreviewInfo(result.data)
        setPreviewVisible(true)
      }
    } catch (error) {
      messageApi.error('获取预览信息失败')
    }
  }

  const handleDownload = async (file: FileInfo) => {
    try {
      const result = await fileApi.getFileUrl(file.objectName)
      if (result.success && result.data?.url) {
        const link = document.createElement('a')
        link.href = result.data.url
        link.download = file.fileName
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
    } catch (error) {
      messageApi.error('获取下载链接失败')
    }
  }

  const handleDelete = async (file: FileInfo) => {
    try {
      const result = await fileApi.deleteFile(file.objectName)
      if (result.success) {
        messageApi.success('删除成功')
        fetchFileList()
      }
    } catch (error) {
      messageApi.error('删除失败')
    }
  }

  const renderPreviewContent = () => {
    if (!previewInfo) return null

    if (!previewInfo.canPreview) {
      return (
        <div className="preview-unsupported">
          <FileOutlined style={{ fontSize: 64, color: '#999', marginBottom: 16 }} />
          <p>该文件类型暂不支持在线预览</p>
          <p style={{ color: '#666', marginTop: 8 }}>请下载后查看</p>
        </div>
      )
    }

    switch (previewInfo.fileType) {
      case 'image':
        return (
          <img
            src={previewInfo.url}
            alt={previewInfo.fileName}
            style={{ maxWidth: '100%', maxHeight: '100%' }}
          />
        )
      case 'video':
        return (
          <video
            src={previewInfo.url}
            controls
            autoPlay
            style={{ maxWidth: '100%', maxHeight: '100%' }}
          />
        )
      case 'pdf':
        return (
          <iframe
            src={previewInfo.url}
            title={previewInfo.fileName}
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
        )
      default:
        return (
          <div className="preview-unsupported">
            <FileOutlined style={{ fontSize: 64, color: '#999', marginBottom: 16 }} />
            <p>该文件类型暂不支持在线预览</p>
          </div>
        )
    }
  }

  const columns: TableProps<FileInfo>['columns'] = [
    {
      title: '文件名',
      dataIndex: 'fileName',
      key: 'fileName',
      render: (text, record) => (
        <Space>
          {getFileIcon(text, record.contentType)}
          <span>{text}</span>
        </Space>
      ),
    },
    {
      title: '类型',
      key: 'type',
      render: (_, record) => getFileTypeTag(record.fileName, record.contentType),
      width: 100,
    },
    {
      title: '大小',
      dataIndex: 'size',
      key: 'size',
      render: (size) => formatFileSize(size),
      width: 120,
    },
    {
      title: '修改时间',
      dataIndex: 'lastModified',
      key: 'lastModified',
      render: (time) => new Date(time).toLocaleString('zh-CN'),
      width: 200,
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handlePreview(record)}
          >
            预览
          </Button>
          <Button
            type="link"
            size="small"
            icon={<DownloadOutlined />}
            onClick={() => handleDownload(record)}
          >
            下载
          </Button>
          <Popconfirm
            title="确定要删除这个文件吗？"
            onConfirm={() => handleDelete(record)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      {contextHolder}
      <div style={{ marginBottom: 16, textAlign: 'right' }}>
        <Button icon={<ReloadOutlined />} onClick={fetchFileList} loading={loading}>
          刷新
        </Button>
      </div>

      <Spin spinning={loading}>
        <Table
          columns={columns}
          dataSource={files}
          rowKey="objectName"
          locale={{
            emptyText: (
              <Empty description="暂无文件，请上传文件" />
            ),
          }}
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 个文件`,
          }}
        />
      </Spin>

      <Modal
        title={`预览: ${previewInfo?.fileName}`}
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={[
          <Button key="download" icon={<DownloadOutlined />} onClick={() => {
            if (previewInfo) {
              const link = document.createElement('a')
              link.href = previewInfo.url
              link.download = previewInfo.fileName
              document.body.appendChild(link)
              link.click()
              document.body.removeChild(link)
            }
          }}>
            下载
          </Button>,
          <Button key="close" onClick={() => setPreviewVisible(false)}>
            关闭
          </Button>,
        ]}
        width={800}
        styles={{
          body: {
            height: '70vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            background: '#fafafa',
          },
        }}
      >
        {renderPreviewContent()}
      </Modal>
    </>
  )
}
