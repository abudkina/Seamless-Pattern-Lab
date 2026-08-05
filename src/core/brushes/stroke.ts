import type { BrushDefinition, Point, StrokePoint } from '../../types';
import { getBrush } from './library';

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function seededNoise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 45.164) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Рисует фактурный штамп кисти в точке.
 * Для бесшовности дублирует штамп у краёв тайла (wrap).
 */
export function stampBrush(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  point: StrokePoint,
  brush: BrushDefinition,
  color: string,
  size: number,
  tileSize: number,
): void {
  const radius = Math.max(1, size * brush.sizeFactor * point.pressure);
  const alpha = brush.opacity * Math.min(1, 0.5 + point.pressure * 0.5);

  const offsets = wrapOffsets(point.x, point.y, radius, tileSize);
  for (const offset of offsets) {
    drawStamp(ctx, point.x + offset.x, point.y + offset.y, radius, brush, color, alpha);
  }
}

function wrapOffsets(x: number, y: number, radius: number, tileSize: number): Point[] {
  const result: Point[] = [{ x: 0, y: 0 }];
  if (x < radius) result.push({ x: tileSize, y: 0 });
  if (x > tileSize - radius) result.push({ x: -tileSize, y: 0 });
  if (y < radius) result.push({ x: 0, y: tileSize });
  if (y > tileSize - radius) result.push({ x: 0, y: -tileSize });
  if (x < radius && y < radius) result.push({ x: tileSize, y: tileSize });
  if (x < radius && y > tileSize - radius) result.push({ x: tileSize, y: -tileSize });
  if (x > tileSize - radius && y < radius) result.push({ x: -tileSize, y: tileSize });
  if (x > tileSize - radius && y > tileSize - radius) result.push({ x: -tileSize, y: -tileSize });
  return result;
}

function drawStamp(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  brush: BrushDefinition,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.globalCompositeOperation = brush.composite;
  ctx.globalAlpha = alpha;

  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  const edge = Math.max(0.05, brush.hardness);
  gradient.addColorStop(0, hexToRgba(color, 1));
  gradient.addColorStop(edge, hexToRgba(color, 0.85));
  gradient.addColorStop(1, hexToRgba(color, 0));

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  if (brush.texture > 0.01) {
    const grains = Math.floor(radius * radius * brush.texture * 0.35);
    ctx.globalAlpha = alpha * 0.45;
    ctx.fillStyle = color;
    for (let i = 0; i < grains; i += 1) {
      const nx = seededNoise(x, y, i);
      const ny = seededNoise(y, x, i + 17);
      const angle = nx * Math.PI * 2;
      const dist = ny * radius;
      const gx = x + Math.cos(angle) * dist;
      const gy = y + Math.sin(angle) * dist;
      const grainSize = 0.4 + seededNoise(i, radius, 3) * 1.6 * brush.texture;
      ctx.beginPath();
      ctx.arc(gx, gy, grainSize, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Интерполяция точек штриха с учётом spacing кисти */
export function interpolateStroke(
  from: StrokePoint,
  to: StrokePoint,
  brushId: string,
  size: number,
): StrokePoint[] {
  const brush = getBrush(brushId as Parameters<typeof getBrush>[0]);
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const step = Math.max(1, size * brush.sizeFactor * brush.spacing);
  const count = Math.max(1, Math.ceil(dist / step));
  const points: StrokePoint[] = [];
  for (let i = 1; i <= count; i += 1) {
    const t = i / count;
    points.push({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      pressure: from.pressure + (to.pressure - from.pressure) * t,
    });
  }
  return points;
}
