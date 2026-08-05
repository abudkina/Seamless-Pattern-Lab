import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const out = join(process.cwd(), 'docs', 'screenshots');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });

const canvas = page.locator('.tile-canvas');
const box = await canvas.boundingBox();
if (box) {
  await page.mouse.move(box.x + 80, box.y + 80);
  await page.mouse.down();
  for (let i = 0; i < 12; i += 1) {
    await page.mouse.move(box.x + 80 + i * 12, box.y + 90 + Math.sin(i) * 30);
  }
  await page.mouse.up();
}

await page.waitForTimeout(400);
await page.screenshot({ path: join(out, 'editor-desktop.png'), fullPage: true });

await page.setViewportSize({ width: 320, height: 720 });
await page.waitForTimeout(200);
await page.screenshot({ path: join(out, 'editor-mobile-320.png'), fullPage: true });

await page.setViewportSize({ width: 1440, height: 900 });
await page.goto('http://127.0.0.1:5173/#/mockups', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.screenshot({ path: join(out, 'mockups-desktop.png'), fullPage: true });

await browser.close();
console.info('Скриншоты сохранены в docs/screenshots');
