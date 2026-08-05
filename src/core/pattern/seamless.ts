import type { GridType, PatternMode } from '../../types';
import { buildTilePlacements } from './tiling';
import { AppError } from '../../utils/errors';

export interface SeamlessRenderOptions {
  tile: CanvasImageSource;
  tileSize: number;
  width: number;
  height: number;
  mode: PatternMode;
  grid: GridType;
  zoom: number;
  background?: string;
}

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyCtx = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

function createCanvas(width: number, height: number): { canvas: AnyCanvas; ctx: AnyCtx } {
  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d');
      if (ctx) return { canvas, ctx };
    } catch {
      // fallback ниже
    }
  }

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) return { canvas, ctx };
  }

  throw new AppError('RENDER_CTX', 'Не удалось получить контекст отрисовки');
}

/**
 * Рендерит бесшовный раппорт в OffscreenCanvas (или обычный canvas как запасной вариант).
 */
export function renderSeamlessPattern(options: SeamlessRenderOptions): AnyCanvas {
  const { width, height, tileSize, mode, grid, zoom, background } = options;
  if (width <= 0 || height <= 0) {
    throw new AppError('RENDER_SIZE', 'Некорректный размер области отрисовки');
  }

  const { canvas, ctx } = createCanvas(width, height);

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  const placements = buildTilePlacements(width, height, {
    mode,
    grid,
    tileWidth: tileSize,
    tileHeight: tileSize,
    zoom,
  });

  for (const place of placements) {
    ctx.drawImage(options.tile, place.x, place.y, place.width, place.height);
  }

  return canvas;
}

/** Копирует результат OffscreenCanvas на видимый canvas */
export async function blitToCanvas(
  source: AnyCanvas,
  target: HTMLCanvasElement,
): Promise<void> {
  const ctx = target.getContext('2d');
  if (!ctx) throw new AppError('BLIT', 'Не удалось обновить холст предпросмотра');
  if (target.width !== source.width) target.width = source.width;
  if (target.height !== source.height) target.height = source.height;
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.drawImage(source as CanvasImageSource, 0, 0);
}
