import { mkdir, readFile, writeFile } from 'node:fs/promises';

const resultPath = 'test-results/shicang-bridge-report.json';
const markdownPath = 'docs/TEST_REPORT.md';

const report = JSON.parse(await readFile(resultPath, 'utf8'));
const passed = report.checks.filter((item) => item.status === 'passed').length;
const failed = report.checks.filter((item) => item.status === 'failed').length;

const lines = [
  '# 拾藏自动化测试报告',
  '',
  `生成时间：${report.generatedAt}`,
  '',
  '## 测试工具',
  '',
  '- Playwright：用于启动 Chromium、访问本地页面、执行 DOM 断言和表单交互。',
  '- playwright-bridge：项目内测试桥接层 `tests/playwright-bridge.ts`，用于封装页面定位、断言记录和测试数据采集。',
  '',
  '## 测试环境',
  '',
  `- URL：${report.url}`,
  `- 页面标题：${report.title}`,
  `- 视口：${report.viewport.width} x ${report.viewport.height}`,
  '- 技术栈：Rsbuild + React + TypeScript + Ant Design',
  '',
  '## 测试结论',
  '',
  failed === 0 ? '- 结论：通过' : '- 结论：未通过',
  `- 通过断言：${passed}`,
  `- 失败断言：${failed}`,
  '',
  '## 关键页面指标',
  '',
  `- 左侧导航数量：${report.metrics.navCount}`,
  `- 快捷过滤按钮数量：${report.metrics.filterCount}`,
  `- 内容标签数量：${report.metrics.tabCount}`,
  `- 收藏列表数量：${report.metrics.savedCardCount}`,
  `- 处理步骤数量：${report.metrics.processStepCount}`,
  `- 智能整理面板存在：${report.metrics.hasProcessingPanel ? '是' : '否'}`,
  `- 旧版网格卡片数量：${report.metrics.oldGridCardCount}`,
  '',
  '## 断言明细',
  '',
  '| 用例 | 状态 | 说明 |',
  '| --- | --- | --- |',
  ...report.checks.map(
    (item) => `| ${item.name} | ${item.status === 'passed' ? '通过' : '失败'} | ${item.details ?? ''} |`
  ),
  '',
  '## 覆盖范围',
  '',
  '- 页面标题与路由加载',
  '- 左侧导航、存储空间、用户信息',
  '- 链接导入输入框与保存按钮',
  '- 快捷过滤入口',
  '- 推荐/工具/文章/会话/图片标签区',
  '- 六条收藏列表内容',
  '- 右侧智能整理流程',
  '- 新版列表布局替代旧版三列网格',
  '',
  '## 遗留风险',
  '',
  '- 当前页面是静态原型，未覆盖真实保存、筛选、排序和后端元数据加工接口。',
  '- 未接入视觉回归基线，后续可增加截图对比。'
];

await mkdir('docs', { recursive: true });
await writeFile(markdownPath, `${lines.join('\n')}\n`);
console.log(`Wrote ${markdownPath}`);
