import { describe, expect, it } from 'vitest';
import { extractPaletteFromImageData } from '../../src/core/palette/extractor';
import { AppError } from '../../src/utils/errors';

function makeImageData(
  width: number,
  height: number,
  fill: [number, number, number, number],
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = fill[0];
    data[i + 1] = fill[1];
    data[i + 2] = fill[2];
    data[i + 3] = fill[3];
  }
  return new ImageData(data, width, height);
}

describe('палитра', () => {
  it('извлекает доминирующий цвет', () => {
    const image = makeImageData(16, 16, [200, 40, 40, 255]);
    const palette = extractPaletteFromImageData(image, 3);
    expect(palette.length).toBeGreaterThan(0);
    expect(palette[0]?.hex.startsWith('#')).toBe(true);
  });

  it('бросает ошибку на полностью прозрачном изображении', () => {
    const image = makeImageData(8, 8, [0, 0, 0, 0]);
    expect(() => extractPaletteFromImageData(image)).toThrow(AppError);
  });
});
