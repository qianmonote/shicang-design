import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { ShicangBridge } from './playwright-bridge';

test('拾藏收藏工作台核心体验', async ({ page }) => {
  const bridge = new ShicangBridge(page);
  await bridge.openHome();

  await bridge.check('页面标题正确', async () => {
    await expect(page).toHaveTitle('拾藏 - 微信收藏整理工作台');
  });

  await bridge.expectVisible('品牌名称可见', page.locator('.brand-title'));
  await bridge.expectVisible('新建收藏按钮可见', page.getByRole('button', { name: '新建收藏' }));
  await bridge.expectVisible('导入输入框可见', bridge.inputByPlaceholder('粘贴链接或拖入内容...'));
  await bridge.expectVisible('保存按钮可见', page.locator('.save-button'));
  await bridge.expectVisible('右侧智能整理面板可见', page.locator('.processing-panel'));

  await bridge.expectCount('左侧导航数量正确', page.locator('.nav-link'), 7);
  await bridge.expectCount('快捷过滤数量正确', page.locator('.quick-filters button'), 5);
  await bridge.expectCount('内容标签数量正确', page.locator('.tabs button'), 5);
  await bridge.expectCount('收藏列表数量正确', page.locator('.saved-card'), 6);
  await bridge.expectCount('处理步骤数量正确', page.locator('.process-step'), 3);
  await bridge.expectCount('旧版网格卡片已移除', page.locator('.collection-card'), 0);

  await bridge.check('默认推荐标签激活', async () => {
    await expect(page.locator('.tabs button.active')).toHaveText('推荐');
  });

  await bridge.check('导入输入框可编辑', async () => {
    const input = await bridge.fillImport('https://github.com/openai/codex');
    await expect(input).toHaveValue('https://github.com/openai/codex');
  });

  await bridge.expectVisible('GitHub 收藏项可见', bridge.byText('awesome-copilot-prompts'));
  await bridge.expectVisible(
    'RAG 收藏项可见',
    bridge.byText('RAG 系统为什么需要重排序 (Reranking)')
  );
  await bridge.expectVisible('微信会话收藏项可见', bridge.byText('和设计同事的灵感片段'));
  await bridge.expectVisible('处理对象 URL 可见', page.locator('.target-card div'));

  const report = await bridge.collectReport();
  await mkdir('test-results', { recursive: true });
  await writeFile('test-results/shicang-bridge-report.json', JSON.stringify(report, null, 2));
});
