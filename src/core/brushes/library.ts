import type { BrushDefinition, BrushId } from '../../types';

/** Библиотека фактурных кистей */
export const BRUSH_LIBRARY: Record<BrushId, BrushDefinition> = {
  marker: {
    id: 'marker',
    name: 'Маркер',
    description: 'Полупрозрачный насыщенный след, как у спиртового маркера',
    opacity: 0.55,
    sizeFactor: 1.15,
    hardness: 0.85,
    texture: 0.08,
    composite: 'source-over',
    spacing: 0.22,
  },
  pencil: {
    id: 'pencil',
    name: 'Карандаш',
    description: 'Зернистый графитовый штрих',
    opacity: 0.7,
    sizeFactor: 0.7,
    hardness: 0.35,
    texture: 0.55,
    composite: 'source-over',
    spacing: 0.18,
  },
  soft: {
    id: 'soft',
    name: 'Мягкая кисть',
    description: 'Мягкий живописный край',
    opacity: 0.45,
    sizeFactor: 1.4,
    hardness: 0.15,
    texture: 0.12,
    composite: 'source-over',
    spacing: 0.2,
  },
  airbrush: {
    id: 'airbrush',
    name: 'Аэрограф',
    description: 'Лёгкая дымка с широким рассеиванием',
    opacity: 0.18,
    sizeFactor: 2.2,
    hardness: 0.05,
    texture: 0.2,
    composite: 'source-over',
    spacing: 0.12,
  },
  ink: {
    id: 'ink',
    name: 'Чернила',
    description: 'Плотный контрастный штрих',
    opacity: 0.95,
    sizeFactor: 0.85,
    hardness: 0.95,
    texture: 0.05,
    composite: 'source-over',
    spacing: 0.25,
  },
  chalk: {
    id: 'chalk',
    name: 'Мел',
    description: 'Сухая фактурная крошка',
    opacity: 0.65,
    sizeFactor: 1.3,
    hardness: 0.25,
    texture: 0.75,
    composite: 'source-over',
    spacing: 0.16,
  },
};

export const BRUSH_LIST: BrushDefinition[] = Object.values(BRUSH_LIBRARY);

export function getBrush(id: BrushId): BrushDefinition {
  return BRUSH_LIBRARY[id] ?? BRUSH_LIBRARY.marker;
}

export function listBrushIds(): BrushId[] {
  return Object.keys(BRUSH_LIBRARY) as BrushId[];
}
