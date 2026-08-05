import type { ExportFormat, GridType, PatternMode } from '../../types';
import { AppError } from '../../utils/errors';
import { renderSeamlessPattern } from '../pattern/seamless';

export interface ExportOptions {
  tile: HTMLCanvasElement;
  tileSize: number;
  mode: PatternMode;
  grid: GridType;
  zoom: number;
  format: ExportFormat;
  /** Размер экспортируемого изображения */
  outputSize: number;
  quality?: number;
  background?: string;
  filename?: string;
}

function canvasToBlob(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  type: string,
  quality?: number,
): Promise<Blob> {
  if (canvas instanceof HTMLCanvasElement) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) reject(new AppError('EXPORT_BLOB', 'Не удалось создать файл экспорта'));
          else resolve(blob);
        },
        type,
        quality,
      );
    });
  }

  return canvas.convertToBlob({ type, quality });
}

/**
 * Экспортирует бесшовный паттерн в PNG или JPG и инициирует скачивание.
 */
export async function exportPattern(options: ExportOptions): Promise<{ blob: Blob; filename: string }> {
  const mime = options.format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = options.format === 'jpg' ? (options.quality ?? 0.92) : undefined;
  const background = options.format === 'jpg'
    ? (options.background ?? '#ffffff')
    : options.background;

  const rendered = renderSeamlessPattern({
    tile: options.tile,
    tileSize: options.tileSize,
    width: options.outputSize,
    height: options.outputSize,
    mode: options.mode,
    grid: options.grid,
    zoom: options.zoom,
    background,
  });

  let blob: Blob;
  try {
    blob = await canvasToBlob(rendered, mime, quality);
  } catch (error) {
    throw new AppError('EXPORT_FAIL', 'Ошибка при экспорте изображения', error);
  }

  const filename = options.filename
    ?? `бесшовный-паттерн-${Date.now()}.${options.format === 'jpg' ? 'jpg' : 'png'}`;

  return { blob, filename };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
