import { expect, type Locator, type Page } from '@playwright/test';

export type BridgeCheck = {
  name: string;
  status: 'passed' | 'failed';
  details?: string;
};

export type BridgeReport = {
  generatedAt: string;
  url: string;
  title: string;
  viewport: { width: number; height: number };
  checks: BridgeCheck[];
  metrics: Record<string, unknown>;
};

export class ShicangBridge {
  readonly checks: BridgeCheck[] = [];

  constructor(private readonly page: Page) {}

  async openHome() {
    await this.page.goto('/');
    await this.page.waitForLoadState('domcontentloaded');
  }

  byText(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }

  inputByPlaceholder(placeholder: string): Locator {
    return this.page.getByPlaceholder(placeholder);
  }

  async check(name: string, assertion: () => Promise<void>) {
    try {
      await assertion();
      this.checks.push({ name, status: 'passed' });
    } catch (error) {
      const details = error instanceof Error ? error.message : String(error);
      this.checks.push({ name, status: 'failed', details });
      throw error;
    }
  }

  async expectVisible(name: string, locator: Locator) {
    await this.check(name, async () => {
      await expect(locator).toBeVisible();
    });
  }

  async expectCount(name: string, locator: Locator, count: number) {
    await this.check(name, async () => {
      await expect(locator).toHaveCount(count);
    });
  }

  async fillImport(value: string) {
    const input = this.inputByPlaceholder('粘贴链接或拖入内容...');
    await input.fill(value);
    return input;
  }

  async collectReport(): Promise<BridgeReport> {
    const metrics = await this.page.evaluate(() => {
      const navLabels = [...document.querySelectorAll('.nav-link')].map((node) =>
        node.textContent?.replace(/\s+/g, ' ').trim()
      );
      const cardTitles = [...document.querySelectorAll('.saved-card h3')].map((node) =>
        node.textContent?.trim()
      );
      return {
        navCount: document.querySelectorAll('.nav-link').length,
        filterCount: document.querySelectorAll('.quick-filters button').length,
        tabCount: document.querySelectorAll('.tabs button').length,
        savedCardCount: document.querySelectorAll('.saved-card').length,
        processStepCount: document.querySelectorAll('.process-step').length,
        hasProcessingPanel: Boolean(document.querySelector('.processing-panel')),
        oldGridCardCount: document.querySelectorAll('.collection-card').length,
        navLabels,
        cardTitles
      };
    });

    const viewport = this.page.viewportSize() ?? { width: 0, height: 0 };

    return {
      generatedAt: new Date().toISOString(),
      url: this.page.url(),
      title: await this.page.title(),
      viewport,
      checks: this.checks,
      metrics
    };
  }
}
