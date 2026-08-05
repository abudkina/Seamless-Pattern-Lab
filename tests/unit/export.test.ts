import { describe, expect, it } from 'vitest';
import { exportPattern } from '../../src/core/export/exporter';
import { renderSeamlessPattern } from '../../src/core/pattern/seamless';

describe('экспорт и бесшовный рендер', () => {
  it('рисует паттерн в offscreen/canvas', () => {
    const tile = document.createElement('canvas');
    tile.width = 32;
    tile.height = 32;

    const rendered = renderSeamlessPattern({
      tile,
      tileSize: 32,
      width: 96,
      height: 96,
      mode: 'repeat',
      grid: 'square',
      zoom: 1,
      background: '#ffffff',
    });

    expect(rendered.width).toBe(96);
    expect(rendered.height).toBe(96);
  });

  it('экспортирует png blob', async () => {
    const tile = document.createElement('canvas');
    tile.width = 32;
    tile.height = 32;

    const result = await exportPattern({
      tile,
      tileSize: 32,
      mode: 'brick',
      grid: 'diamond',
      zoom: 1,
      format: 'png',
      outputSize: 64,
      background: '#eeeeee',
      filename: 'тест.png',
    });
    expect(result.blob.size).toBeGreaterThan(0);
    expect(result.filename).toBe('тест.png');
    expect(result.blob.type).toContain('png');
  });
});
