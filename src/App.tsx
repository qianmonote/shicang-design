import {
  AppstoreFilled,
  AppstoreOutlined,
  BellOutlined,
  BookOutlined,
  CheckOutlined,
  DownOutlined,
  FileImageOutlined,
  GithubFilled,
  GithubOutlined,
  HeartFilled,
  InfoCircleOutlined,
  LinkOutlined,
  MenuOutlined,
  MessageOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  ReadOutlined,
  SearchOutlined,
  SettingOutlined,
  TagsOutlined,
  ToolOutlined,
  WechatFilled
} from '@ant-design/icons';
import {
  Avatar,
  Badge,
  Button,
  ConfigProvider,
  Flex,
  Input,
  Layout,
  Progress,
  Space,
  Tag,
  Typography
} from 'antd';
import type { CSSProperties, ReactNode } from 'react';

const { Sider, Header, Content } = Layout;
const { Text, Title, Paragraph } = Typography;

type NavItem = {
  label: string;
  count?: number;
  icon: ReactNode;
  active?: boolean;
};

type SavedItem = {
  title: string;
  summary: string;
  time: string;
  source: string;
  sourceIcon: ReactNode;
  sourceClass: string;
  tags: string[];
  preview: ReactNode;
};

const navItems: NavItem[] = [
  { label: '全部收藏', count: 342, icon: <AppstoreFilled />, active: true },
  { label: '开源工具', count: 68, icon: <ToolOutlined /> },
  { label: '技术文章', count: 126, icon: <BookOutlined /> },
  { label: '图片素材', count: 54, icon: <FileImageOutlined /> },
  { label: '微信会话', count: 37, icon: <MessageOutlined /> },
  { label: '稍后阅读', count: 28, icon: <ReadOutlined /> },
  { label: '标签管理', icon: <TagsOutlined /> }
];

const sourceFilters = [
  { label: 'GitHub', icon: <GithubFilled /> },
  { label: '公众号', icon: <span className="filter-rss">rss</span> },
  { label: 'X', icon: <span className="filter-x">X</span> },
  { label: '图片', icon: <FileImageOutlined /> },
  { label: '微信', icon: <MessageOutlined /> }
];

const tagTone: Record<string, CSSProperties> = {
  开源工具: { color: '#0f766e', background: '#f0fdfa', borderColor: '#f0fdfa' },
  AI: { color: '#475569', background: '#f1f5f9', borderColor: '#f1f5f9' },
  技术科普: { color: '#4338ca', background: '#eef2ff', borderColor: '#eef2ff' },
  LLM: { color: '#475569', background: '#f1f5f9', borderColor: '#f1f5f9' },
  产品: { color: '#1d4ed8', background: '#eff6ff', borderColor: '#eff6ff' },
  增长: { color: '#475569', background: '#f1f5f9', borderColor: '#f1f5f9' },
  微信会话: { color: '#15803d', background: '#f0fdf4', borderColor: '#f0fdf4' },
  图片素材: { color: '#be123c', background: '#fff1f2', borderColor: '#fff1f2' },
  风景: { color: '#475569', background: '#f1f5f9', borderColor: '#f1f5f9' },
  技术文章: { color: '#0f766e', background: '#f0fdfa', borderColor: '#f0fdfa' }
};

const savedItems: SavedItem[] = [
  {
    title: 'awesome-copilot-prompts',
    summary: '精心整理的 GitHub Copilot 高效提示词大全，涵盖前端、后端开发及测试用例生成。',
    time: '10 分钟前',
    source: 'GitHub',
    sourceIcon: <GithubOutlined />,
    sourceClass: 'github',
    tags: ['开源工具', 'AI'],
    preview: <RepoPreview />
  },
  {
    title: 'RAG 系统为什么需要重排序 (Reranking)',
    summary: '深度解析检索增强生成(RAG)架构中重排序阶段的核心价值。',
    time: '2 小时前',
    source: '公众号',
    sourceIcon: <span className="source-rss">rss</span>,
    sourceClass: 'wechat',
    tags: ['技术科普', 'LLM'],
    preview: <IconPreview icon={<BookOutlined />} tone="teal" />
  },
  {
    title: '一条关于产品增长的观察',
    summary: '很多出海工具产品的早期增长并非来自完美的 SEO，而是抓住了某个特定社区的痛点。',
    time: '昨天',
    source: 'Post',
    sourceIcon: <span className="source-x">X</span>,
    sourceClass: 'x',
    tags: ['产品', '增长'],
    preview: <XPreview />
  },
  {
    title: '和设计同事的灵感片段',
    summary: '聊天记录截图 / 共 3 张图片',
    time: '昨天',
    source: '微信',
    sourceIcon: <MessageOutlined />,
    sourceClass: 'wechat',
    tags: ['微信会话'],
    preview: <IconPreview icon={<MessageOutlined />} tone="green" />
  },
  {
    title: '瑞士旅行风景参考',
    summary: '精选因特拉肯周边徒步路线的实拍原图，色彩搭配非常适合做视觉参考。',
    time: '2天前',
    source: '小红书',
    sourceIcon: <HeartFilled />,
    sourceClass: 'red',
    tags: ['图片素材', '风景'],
    preview: <LandscapePreview />
  },
  {
    title: '向量数据库入门：原理与选型',
    summary: '全面对比 Pinecone, Milvus 和 Qdrant。从 HNSW 算法底层逻辑讲起。',
    time: '3天前',
    source: '掘金',
    sourceIcon: <BookOutlined />,
    sourceClass: 'juejin',
    tags: ['技术文章'],
    preview: <VectorPreview />
  }
];

function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#0d9488',
          colorText: '#1a1c1c',
          colorTextSecondary: '#3d4947',
          colorBorder: '#bcc9c6',
          borderRadius: 8,
          fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        }
      }}
    >
      <Layout className="app-shell">
        <Sider width={240} className="side-nav">
          <div className="brand">
            <div className="brand-token">⬢</div>
            <div>
              <Text className="brand-title">拾藏</Text>
              <Text className="brand-subtitle">Personal Collection</Text>
            </div>
          </div>

          <Button type="primary" block icon={<PlusOutlined />} className="primary-action">
            新建收藏
          </Button>

          <nav className="nav-stack">
            {navItems.map((item) => (
              <button className={`nav-link ${item.active ? 'active' : ''}`} key={item.label}>
                <span>
                  {item.icon}
                  {item.label}
                </span>
                {item.count ? <em>{item.count}</em> : null}
              </button>
            ))}
          </nav>

          <div className="side-footer">
            <div className="storage-box">
              <Flex justify="space-between" align="center">
                <Text>存储空间</Text>
                <Text className="storage-value">2.3 GB / 10 GB</Text>
              </Flex>
              <Progress percent={23} showInfo={false} strokeColor="#0d9488" />
              <a>升级容量</a>
            </div>

            <div className="profile-row">
              <Avatar src="https://api.dicebear.com/9.x/notionists/svg?seed=baizhou" />
              <Text>柏舟</Text>
              <Tag className="pro-tag">PRO</Tag>
            </div>

            <Flex gap={18} className="system-links">
              <span>
                <SettingOutlined /> Settings
              </span>
              <span>
                <QuestionCircleOutlined /> Help
              </span>
            </Flex>
          </div>
        </Sider>

        <Layout className="page">
          <Header className="top-appbar">
            <div />
            <Space size={14} className="utility-icons">
              <Button type="text" shape="circle" icon={<SearchOutlined />} />
              <Badge dot>
                <Button type="text" shape="circle" icon={<BellOutlined />} />
              </Badge>
              <Button type="text" shape="circle" icon={<SettingOutlined />} />
            </Space>
          </Header>

          <Content className="workspace">
            <main className="main-canvas">
              <section className="capture-area">
                <Input
                  size="large"
                  className="capture-input"
                  prefix={<LinkOutlined />}
                  placeholder="粘贴链接或拖入内容..."
                  suffix={
                    <Button type="primary" className="save-button">
                      保存
                    </Button>
                  }
                />

                <Flex gap={8} align="center" wrap="wrap" className="quick-filters">
                  <Text>快捷过滤:</Text>
                  {sourceFilters.map((filter) => (
                    <Button key={filter.label} size="small" icon={filter.icon}>
                      {filter.label}
                    </Button>
                  ))}
                </Flex>
              </section>

              <section className="content-toolbar">
                <Space size={24} className="tabs">
                  {['推荐', '工具', '文章', '会话', '图片'].map((tab, index) => (
                    <button className={index === 0 ? 'active' : ''} key={tab}>
                      {tab}
                    </button>
                  ))}
                </Space>

                <Space size={10} className="toolbar-actions">
                  <Button type="text">
                    最新 <DownOutlined />
                  </Button>
                  <span className="divider" />
                  <Button type="text" icon={<MenuOutlined />} />
                  <div className="view-switch">
                    <Button type="text" icon={<AppstoreOutlined />} />
                    <Button type="text" className="active" icon={<MenuOutlined />} />
                  </div>
                </Space>
              </section>

              <section className="saved-list">
                {savedItems.map((item) => (
                  <article className="saved-card" key={item.title}>
                    <div className="thumb">{item.preview}</div>
                    <div className="saved-body">
                      <Flex justify="space-between" align="start" gap={16}>
                        <Title level={3}>{item.title}</Title>
                        <Text className="time">{item.time}</Text>
                      </Flex>
                      <Paragraph className={item.source === '微信' ? 'italic' : ''}>
                        {item.summary}
                      </Paragraph>
                      <Flex align="center" justify="space-between">
                        <Space size={6}>
                          {item.tags.map((tag) => (
                            <Tag key={tag} style={tagTone[tag]}>
                              {tag}
                            </Tag>
                          ))}
                        </Space>
                        <Space size={6} className="source-line">
                          <span className={`source-mark ${item.sourceClass}`}>{item.sourceIcon}</span>
                          <Text>{item.source}</Text>
                        </Space>
                      </Flex>
                    </div>
                  </article>
                ))}
              </section>
            </main>

            <aside className="processing-panel">
              <Title level={2}>
                <span className="spark">✦</span>
                智能整理中
              </Title>

              <div className="target-card">
                <Text>处理对象</Text>
                <div>https://example.com/long-article-url...</div>
              </div>

              <div className="process-steps">
                <ProcessStep done title="读取链接内容" desc="已抓取正文及元数据" />
                <ProcessStep active title="提取核心标题与摘要" desc="正在生成结构化信息" />
                <ProcessStep title="智能打标签分类" desc="等待上一步完成" faded />
              </div>

              <div className="panel-foot">
                <Text>
                  <InfoCircleOutlined /> AI 可能会出错，请在保存后核对
                </Text>
                <Button block>取消处理</Button>
              </div>
            </aside>
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

function ProcessStep({
  title,
  desc,
  done,
  active,
  faded
}: {
  title: string;
  desc: string;
  done?: boolean;
  active?: boolean;
  faded?: boolean;
}) {
  return (
    <div className={`process-step ${active ? 'active' : ''} ${faded ? 'faded' : ''}`}>
      <span className="step-dot">{done ? <CheckOutlined /> : active ? <i /> : <b />}</span>
      <h4>{title}</h4>
      {active ? (
        <div className="skeleton">
          <span />
          <span />
          <span />
        </div>
      ) : (
        <p>{desc}</p>
      )}
    </div>
  );
}

function RepoPreview() {
  return (
    <div className="repo-preview">
      <strong>awesome</strong>
      <span>copilot</span>
      <em>prompts</em>
    </div>
  );
}

function IconPreview({ icon, tone }: { icon: ReactNode; tone: 'teal' | 'green' }) {
  return <div className={`icon-preview ${tone}`}>{icon}</div>;
}

function XPreview() {
  return <div className="x-preview">X</div>;
}

function LandscapePreview() {
  return (
    <div className="landscape-preview">
      <span className="peak a" />
      <span className="peak b" />
      <i />
    </div>
  );
}

function VectorPreview() {
  return (
    <div className="vector-preview">
      <div className="query" />
      <span>→</span>
      <div className="db" />
      <span>→</span>
      <div className="nodes">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

export default App;
