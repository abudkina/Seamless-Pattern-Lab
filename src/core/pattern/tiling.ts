import type { GridType, PatternMode, TileOffset } from '../../types';

export interface TilingParams {
  mode: PatternMode;
  grid: GridType;
  tileWidth: number;
  tileHeight: number;
  /** Масштаб отображения плитки */
  zoom: number;
}

export interface TilePlacement {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Вычисляет смещение соседней плитки для режима раппорта.
 * half-drop — вертикальный полусдвиг, brick — горизонтальный.
 */
export function getModeOffset(
  mode: PatternMode,
  tileWidth: number,
  tileHeight: number,
): TileOffset {
  switch (mode) {
    case 'half-drop':
      return { x: 0, y: tileHeight / 2 };
    case 'brick':
      return { x: tileWidth / 2, y: 0 };
    case 'repeat':
    default:
      return { x: 0, y: 0 };
  }
}

/**
 * Шаг сетки с учётом типа ячейки (квадрат / соты / ромб).
 */
export function getGridStep(
  grid: GridType,
  tileWidth: number,
  tileHeight: number,
): { stepX: number; stepY: number; rowOffsetX: number } {
  switch (grid) {
    case 'hexagon':
      return {
        stepX: tileWidth * 0.75,
        stepY: tileHeight * Math.sqrt(3) / 2,
        rowOffsetX: tileWidth * 0.375,
      };
    case 'diamond':
      return {
        stepX: tileWidth * Math.SQRT1_2,
        stepY: tileHeight * Math.SQRT1_2,
        rowOffsetX: tileWidth * Math.SQRT1_2 / 2,
      };
    case 'square':
    default:
      return {
        stepX: tileWidth,
        stepY: tileHeight,
        rowOffsetX: 0,
      };
  }
}

/**
 * Строит список позиций плиток для заполнения области просмотра.
 */
export function buildTilePlacements(
  viewWidth: number,
  viewHeight: number,
  params: TilingParams,
): TilePlacement[] {
  const w = Math.max(1, params.tileWidth * params.zoom);
  const h = Math.max(1, params.tileHeight * params.zoom);
  const modeOffset = getModeOffset(params.mode, w, h);
  const grid = getGridStep(params.grid, w, h);

  const placements: TilePlacement[] = [];
  const startCol = -2;
  const startRow = -2;
  const endCol = Math.ceil(viewWidth / grid.stepX) + 3;
  const endRow = Math.ceil(viewHeight / grid.stepY) + 3;

  for (let row = startRow; row <= endRow; row += 1) {
    for (let col = startCol; col <= endCol; col += 1) {
      let x = col * grid.stepX;
      let y = row * grid.stepY;

      if (params.mode === 'brick' && row % 2 !== 0) {
        x += modeOffset.x;
      }
      if (params.mode === 'half-drop' && col % 2 !== 0) {
        y += modeOffset.y;
      }
      if ((params.grid === 'hexagon' || params.grid === 'diamond') && row % 2 !== 0) {
        x += grid.rowOffsetX;
      }

      placements.push({ x, y, width: w, height: h });
    }
  }

  return placements;
}

/** Период бесшовности по оси X/Y для текущего режима */
export function getSeamlessPeriod(
  mode: PatternMode,
  grid: GridType,
  tileWidth: number,
  tileHeight: number,
): { periodX: number; periodY: number } {
  const step = getGridStep(grid, tileWidth, tileHeight);
  if (mode === 'brick') {
    return { periodX: step.stepX * 2, periodY: step.stepY };
  }
  if (mode === 'half-drop') {
    return { periodX: step.stepX, periodY: step.stepY * 2 };
  }
  return { periodX: step.stepX, periodY: step.stepY };
}
