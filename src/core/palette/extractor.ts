import type { PaletteColor } from '../../types';
import { AppError } from '../../utils/errors';
import { clamp } from '../../utils/validation';

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => v.toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Извлекает доминирующую палитру из ImageData квантованием по корзинам.
 */
export function extractPaletteFromImageData(
  imageData: ImageData,
  maxColors = 6,
): PaletteColor[] {
  if (!imageData || imageData.width <= 0 || imageData.height <= 0) {
    throw new AppError('PALETTE_EMPTY', 'Не удалось прочитать изображение для палитры');
  }

  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
  const data = imageData.data;
  const step = Math.max(1, Math.floor((data.length / 4) / 8000));

  for (let i = 0; i < data.length; i += 4 * step) {
    const a = data[i + 3];
    if (a < 128) continue;
    const r = data[i] >> 4 << 4;
    const g = data[i + 1] >> 4 << 4;
    const b = data[i + 2] >> 4 << 4;
    const key = `${r},${g},${b}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.count += 1;
      existing.r += data[i];
      existing.g += data[i + 1];
      existing.b += data[i + 2];
    } else {
      buckets.set(key, { r: data[i], g: data[i + 1], b: data[i + 2], count: 1 });
    }
  }

  if (buckets.size === 0) {
    throw new AppError('PALETTE_EMPTY', 'На изображении нет непрозрачных пикселей');
  }

  const sorted = [...buckets.values()]
    .map((bucket) => {
      const rgb: [number, number, number] = [
        Math.round(bucket.r / bucket.count),
        Math.round(bucket.g / bucket.count),
        Math.round(bucket.b / bucket.count),
      ];
      return { rgb, count: bucket.count };
    })
    .sort((a, b) => b.count - a.count);

  const selected: { rgb: [number, number, number]; count: number }[] = [];
  for (const candidate of sorted) {
    const tooClose = selected.some((s) => colorDistance(s.rgb, candidate.rgb) < 28);
    if (!tooClose) {
      selected.push(candidate);
    }
    if (selected.length >= maxColors) break;
  }

  const total = selected.reduce((sum, s) => sum + s.count, 0) || 1;
  return selected.map((s) => ({
    hex: rgbToHex(s.rgb[0], s.rgb[1], s.rgb[2]),
    rgb: s.rgb,
    share: clamp(s.count / total, 0, 1),
  }));
}

/** Уменьшает изображение и возвращает ImageData для анализа */
export async function imageToSampleData(
  source: CanvasImageSource,
  maxSide = 128,
): Promise<ImageData> {
  const width = 'width' in source ? Number(source.width) : maxSide;
  const height = 'height' in source ? Number(source.height) : maxSide;
  if (!width || !height) {
    throw new AppError('IMAGE_SIZE', 'Не удалось определить размер изображения');
  }

  const scale = Math.min(1, maxSide / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new AppError('CANVAS', 'OffscreenCanvas недоступен');
    ctx.drawImage(source as CanvasImageSource, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new AppError('CANVAS', 'Не удалось создать холст');
  ctx.drawImage(source as CanvasImageSource, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}
