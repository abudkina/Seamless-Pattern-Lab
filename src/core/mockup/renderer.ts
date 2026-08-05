import type { MockupKind } from '../../types';
import { AppError } from '../../utils/errors';

interface MockupRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

const REGIONS: Record<MockupKind, MockupRegion> = {
  tshirt: { x: 118, y: 110, width: 164, height: 190 },
  pillow: { x: 70, y: 70, width: 260, height: 260 },
};

/**
 * Накладывает паттерн на векторный мокап (футболка / подушка).
 */
export async function renderMockup(
  pattern: CanvasImageSource,
  kind: MockupKind,
  size = 400,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new AppError('MOCKUP_CTX', 'Не удалось отрисовать мокап');

  const scale = size / 400;
  ctx.scale(scale, scale);

  // Фон сцены
  const bg = ctx.createLinearGradient(0, 0, 400, 400);
  bg.addColorStop(0, '#dfe8e4');
  bg.addColorStop(1, '#c5d2cc');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 400, 400);

  if (kind === 'tshirt') {
    drawTshirt(ctx, pattern);
  } else {
    drawPillow(ctx, pattern);
  }

  return canvas;
}

function drawTshirt(
  ctx: CanvasRenderingContext2D,
  pattern: CanvasImageSource,
): void {
  const region = REGIONS.tshirt;

  // Силуэт футболки
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(130, 70);
  ctx.quadraticCurveTo(200, 40, 270, 70);
  ctx.lineTo(310, 110);
  ctx.lineTo(280, 130);
  ctx.lineTo(270, 120);
  ctx.lineTo(270, 340);
  ctx.quadraticCurveTo(200, 360, 130, 340);
  ctx.lineTo(130, 120);
  ctx.lineTo(120, 130);
  ctx.lineTo(90, 110);
  ctx.closePath();
  ctx.fillStyle = '#f7f4ef';
  ctx.fill();
  ctx.clip();

  // Паттерн в зоне печати + лёгкая перспектива через scale
  ctx.save();
  ctx.beginPath();
  ctx.rect(region.x, region.y, region.width, region.height);
  ctx.clip();
  ctx.globalAlpha = 0.92;
  ctx.drawImage(pattern, region.x - 20, region.y - 20, region.width + 40, region.height + 40);
  ctx.restore();

  ctx.restore();

  // Обводка и тень
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(130, 70);
  ctx.quadraticCurveTo(200, 40, 270, 70);
  ctx.lineTo(310, 110);
  ctx.lineTo(280, 130);
  ctx.lineTo(270, 120);
  ctx.lineTo(270, 340);
  ctx.quadraticCurveTo(200, 360, 130, 340);
  ctx.lineTo(130, 120);
  ctx.lineTo(120, 130);
  ctx.lineTo(90, 110);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(20, 40, 40, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Горловина
  ctx.beginPath();
  ctx.ellipse(200, 78, 28, 14, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20, 40, 40, 0.25)';
  ctx.stroke();
}

function drawPillow(
  ctx: CanvasRenderingContext2D,
  pattern: CanvasImageSource,
): void {
  const region = REGIONS.pillow;

  ctx.save();
  roundRect(ctx, 55, 55, 290, 290, 36);
  ctx.fillStyle = '#f7f4ef';
  ctx.fill();
  ctx.clip();

  ctx.globalAlpha = 0.95;
  ctx.drawImage(pattern, region.x, region.y, region.width, region.height);

  // Мягкий блик
  const gloss = ctx.createLinearGradient(55, 55, 345, 345);
  gloss.addColorStop(0, 'rgba(255,255,255,0.25)');
  gloss.addColorStop(0.5, 'rgba(255,255,255,0)');
  gloss.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = gloss;
  ctx.fillRect(55, 55, 290, 290);
  ctx.restore();

  ctx.save();
  roundRect(ctx, 55, 55, 290, 290, 36);
  ctx.strokeStyle = 'rgba(20, 40, 40, 0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
