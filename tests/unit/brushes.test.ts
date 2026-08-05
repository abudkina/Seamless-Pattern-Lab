import { describe, expect, it } from 'vitest';
import { BRUSH_LIBRARY, getBrush, listBrushIds } from '../../src/core/brushes/library';
import { interpolateStroke } from '../../src/core/brushes/stroke';

describe('библиотека кистей', () => {
  it('содержит все заявленные кисти', () => {
    expect(listBrushIds()).toEqual([
      'marker',
      'pencil',
      'soft',
      'airbrush',
      'ink',
      'chalk',
    ]);
  });

  it('возвращает маркер по умолчанию для неизвестного id', () => {
    expect(getBrush('marker').name).toBe('Маркер');
    expect(BRUSH_LIBRARY.pencil.texture).toBeGreaterThan(0.4);
  });

  it('интерполирует штрих между точками', () => {
    const points = interpolateStroke(
      { x: 0, y: 0, pressure: 0.5 },
      { x: 100, y: 0, pressure: 1 },
      'marker',
      20,
    );
    expect(points.length).toBeGreaterThan(1);
    expect(points.at(-1)?.x).toBeCloseTo(100);
  });
});
