import { test, expect } from '@playwright/test';

test.describe('Редактор', () => {
  test('открывает приложение на русском и показывает бренд', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Seamless Pattern Lab').first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Редактор' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Мокапы' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Экспорт PNG' })).toBeVisible();
  });

  test('переключает тип паттерна и масштаб', async ({ page }) => {
    await page.goto('/');
    await page.locator('#pattern-mode').selectOption('half-drop');
    await expect(page.locator('#pattern-mode')).toHaveValue('half-drop');
    await page.locator('#grid-type').selectOption('hexagon');
    await expect(page.locator('#grid-type')).toHaveValue('hexagon');
    await page.locator('#zoom').fill('150');
    await expect(page.locator('#zoom-value')).toHaveText('150%');
  });

  test('выбирает кисть из библиотеки', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Кисть: Карандаш' }).click();
    await expect(page.locator('#brush-name')).toHaveText('Карандаш');
    await expect(page.getByRole('button', { name: 'Кисть: Карандаш' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('рисует на холсте и очищает', async ({ page }) => {
    await page.goto('/');
    const canvas = page.locator('.tile-canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();
    if (!box) return;

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 20);
    await page.mouse.up();

    await page.getByRole('button', { name: 'Очистить' }).click();
    await expect(page.getByText('Холст очищен')).toBeVisible();
  });

  test('переходит на страницу мокапов', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Мокапы' }).click();
    await expect(page).toHaveURL(/#\/mockups/);
    await expect(page.getByRole('heading', { name: 'Футболка' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Подушка' })).toBeVisible();
  });
});
