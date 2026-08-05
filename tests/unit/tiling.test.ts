import { describe, expect, it } from 'vitest';
import {
  buildTilePlacements,
  getGridStep,
  getModeOffset,
  getSeamlessPeriod,
} from '../../src/core/pattern/tiling';

describe('tiling', () => {
  it('возвращает нулевое смещение для обычного повтора', () => {
    expect(getModeOffset('repeat', 100, 100)).toEqual({ x: 0, y: 0 });
  });

  it('смещает half-drop по вертикали на половину высоты', () => {
    expect(getModeOffset('half-drop', 80, 120)).toEqual({ x: 0, y: 60 });
  });

  it('смещает brick по горизонтали на половину ширины', () => {
    expect(getModeOffset('brick', 80, 120)).toEqual({ x: 40, y: 0 });
  });

  it('считает шаг сот меньше ширины тайла', () => {
    const step = getGridStep('hexagon', 100, 100);
    expect(step.stepX).toBe(75);
    expect(step.stepY).toBeCloseTo(86.602, 2);
    expect(step.rowOffsetX).toBe(37.5);
  });

  it('строит плитки с учётом zoom', () => {
    const placements = buildTilePlacements(200, 200, {
      mode: 'repeat',
      grid: 'square',
      tileWidth: 100,
      tileHeight: 100,
      zoom: 2,
    });
    expect(placements.length).toBeGreaterThan(4);
    expect(placements[0]?.width).toBe(200);
    expect(placements[0]?.height).toBe(200);
  });

  it('для brick сдвигает нечётные строки', () => {
    const placements = buildTilePlacements(300, 300, {
      mode: 'brick',
      grid: 'square',
      tileWidth: 100,
      tileHeight: 100,
      zoom: 1,
    });
    const oddRows = placements.filter((p) => p.y === 100);
    expect(oddRows.some((p) => p.x === 50)).toBe(true);
  });

  it('считает период бесшовности для half-drop', () => {
    expect(getSeamlessPeriod('half-drop', 'square', 64, 64)).toEqual({
      periodX: 64,
      periodY: 128,
    });
  });
});
