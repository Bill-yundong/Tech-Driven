import { useState } from 'react'
import { Card, Typography, Layout } from 'antd'
import FileUpload from './components/FileUpload'
import FileList from './components/FileList'

const { Title, Text } = Typography
const { Header, Content } = Layout

function App() {
  const [refreshKey, setRefreshKey] = useState(0)

  const handleUploadComplete = () => {
    setRefreshKey((prev) => prev + 1)
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          background: 'linear-gradient(135deg, #1890ff 0%, #722ed1 100%)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 48px',
        }}
      >
        <Title
          level={3}
          style={{
            color: 'white',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          ☁️ 云存储平台
        </Title>
        <Text style={{ color: 'rgba(255,255,255,0.8)', marginLeft: 24 }}>
          现代化私有云存储解决方案
        </Text>
      </Header>

      <Content style={{ padding: '32px 48px', background: '#f0f2f5' }}>
        <Card
          style={{
            marginBottom: 24,
            borderRadius: 12,
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          }}
        >
          <FileUpload onUploadComplete={handleUploadComplete} />
        </Card>

        <Card
          style={{
            borderRadius: 12,
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          }}
          title="文件列表"
        >
          <FileList refreshKey={refreshKey} />
        </Card>
      </Content>
    </Layout>
  )
}

export default App
