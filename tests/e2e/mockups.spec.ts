import { test, expect } from '@playwright/test';

test.describe('Мокапы', () => {
  test('переключает футболку и подушку', async ({ page }) => {
    await page.goto('/#/mockups');
    await expect(page.getByRole('heading', { name: 'Футболка' })).toBeVisible();
    await page.getByRole('button', { name: 'Подушка' }).click();
    await expect(page.getByRole('heading', { name: 'Подушка' })).toBeVisible();
    await page.getByRole('button', { name: 'Обновить' }).click();
    await expect(page.getByText('Мокап обновлён')).toBeVisible();
  });

  test('возвращается в редактор', async ({ page }) => {
    await page.goto('/#/mockups');
    await page.getByRole('button', { name: 'В редактор' }).click();
    await expect(page.getByRole('button', { name: 'Экспорт PNG' })).toBeVisible();
  });
});
