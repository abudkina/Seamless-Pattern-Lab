import type { BrushId, StrokePoint } from '../../types';
import { getBrush } from '../brushes/library';
import { interpolateStroke, stampBrush } from '../brushes/stroke';
import { AppError } from '../../utils/errors';

/**
 * Движок рисования на тайле с бесшовным wrap по краям.
 */
export class DrawingEngine {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private drawing = false;
  private lastPoint: StrokePoint | null = null;
  private tileSize: number;
  private backgroundColor: string;

  constructor(tileSize: number, backgroundColor: string) {
    this.tileSize = tileSize;
    this.backgroundColor = backgroundColor;
    this.canvas = document.createElement('canvas');
    this.canvas.width = tileSize;
    this.canvas.height = tileSize;
    this.canvas.className = 'tile-canvas';
    this.canvas.setAttribute('aria-label', 'Холст для рисования бесшовного тайла');
    this.canvas.setAttribute('role', 'img');

    const ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new AppError('DRAW_CTX', 'Не удалось создать холст рисования');
    this.ctx = ctx;
    this.clear();
  }

  get size(): number {
    return this.tileSize;
  }

  clear(): void {
    this.ctx.fillStyle = this.backgroundColor;
    this.ctx.fillRect(0, 0, this.tileSize, this.tileSize);
  }

  setBackground(color: string): void {
    this.backgroundColor = color;
  }

  resize(tileSize: number): void {
    const prev = document.createElement('canvas');
    prev.width = this.tileSize;
    prev.height = this.tileSize;
    const pctx = prev.getContext('2d');
    pctx?.drawImage(this.canvas, 0, 0);
    this.tileSize = tileSize;
    this.canvas.width = tileSize;
    this.canvas.height = tileSize;
    this.clear();
    this.ctx.drawImage(prev, 0, 0, tileSize, tileSize);
  }

  async loadImage(source: CanvasImageSource): Promise<void> {
    this.clear();
    this.ctx.drawImage(source, 0, 0, this.tileSize, this.tileSize);
  }

  beginStroke(point: StrokePoint, brushId: BrushId, color: string, size: number): void {
    this.drawing = true;
    this.lastPoint = point;
    stampBrush(this.ctx, point, getBrush(brushId), color, size, this.tileSize);
  }

  moveStroke(point: StrokePoint, brushId: BrushId, color: string, size: number): void {
    if (!this.drawing || !this.lastPoint) return;
    const points = interpolateStroke(this.lastPoint, point, brushId, size);
    const brush = getBrush(brushId);
    for (const p of points) {
      stampBrush(this.ctx, p, brush, color, size, this.tileSize);
    }
    this.lastPoint = point;
  }

  endStroke(): void {
    this.drawing = false;
    this.lastPoint = null;
  }

  isDrawing(): boolean {
    return this.drawing;
  }

  toDataURL(type = 'image/png'): string {
    return this.canvas.toDataURL(type);
  }

  async toBlob(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      this.canvas.toBlob((blob) => {
        if (!blob) reject(new AppError('TILE_BLOB', 'Не удалось сохранить тайл'));
        else resolve(blob);
      }, 'image/png');
    });
  }
}
