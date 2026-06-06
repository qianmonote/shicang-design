# 拾藏 Shicang Design

拾藏是一个面向个人知识管理的收藏整理工作台原型，用来统一收集和整理微信、公众号、GitHub、X、图片素材、技术文章等分散收藏。

当前项目是 `Rsbuild + React + TypeScript` 实现的桌面端高保真前端原型，重点验证信息架构、收藏流布局和智能整理体验。

## 功能亮点

- 统一收藏入口：模拟粘贴链接或内容后的保存流程。
- 多来源收藏流：展示 GitHub、公众号、X、微信会话、小红书、掘金等内容来源。
- 智能整理面板：呈现读取链接、提取标题摘要、自动分类打标签的处理状态。
- 分类导航：支持全部收藏、开源工具、技术文章、图片素材、微信会话、稍后阅读和标签管理。
- 快捷筛选：提供 GitHub、公众号、X、图片、微信等来源过滤入口。
- 桌面工作台布局：左侧导航、中间收藏列表、右侧处理状态面板，适合高密度信息扫描。

## 技术栈

- React 19
- TypeScript
- Rsbuild
- Ant Design
- Playwright

## 快速开始

安装依赖：

```bash
npm install
```

启动开发环境：

```bash
npm run dev
```

构建生产产物：

```bash
npm run build
```

运行端到端测试：

```bash
npm run test:e2e
```

## 项目结构

```text
.
├── src/                    # 应用源码
├── tests/                  # Playwright 测试与报告生成脚本
├── docs/                   # PRD、测试报告、部署说明
├── deploy/                 # EC2 部署脚本与策略参考
├── package.json
├── rsbuild.config.ts
├── playwright.config.ts
└── tsconfig.json
```

## 部署

当前项目已部署到 EC2，由 Nginx 托管静态构建产物：

```text
http://47.128.245.53/
```

部署说明见 [docs/EC2_DEPLOYMENT.md](docs/EC2_DEPLOYMENT.md)。

## 当前状态

这是一个静态高保真原型，当前使用前端静态数据模拟收藏内容和智能整理流程。后续可继续接入真实收藏保存 API、URL 元数据抓取、全文搜索、标签编辑和归档能力。
