/** Общие типы приложения Seamless Pattern Lab */

export type PatternMode = 'repeat' | 'half-drop' | 'brick';

export type GridType = 'square' | 'hexagon' | 'diamond';

export type BrushId = 'marker' | 'pencil' | 'soft' | 'airbrush' | 'ink' | 'chalk';

export type ExportFormat = 'png' | 'jpg';

export type AppRoute = 'editor' | 'mockups';

export type MockupKind = 'tshirt' | 'pillow';

export interface Point {
  x: number;
  y: number;
}

export interface StrokePoint extends Point {
  pressure: number;
}

export interface BrushDefinition {
  id: BrushId;
  name: string;
  description: string;
  /** Непрозрачность мазка (0–1) */
  opacity: number;
  /** Размер относительно ползунка размера */
  sizeFactor: number;
  /** Жёсткость края (0 — мягкий, 1 — жёсткий) */
  hardness: number;
  /** Сила фактурного шума */
  texture: number;
  /** Режим наложения */
  composite: GlobalCompositeOperation;
  /** Расстояние между штампами кисти */
  spacing: number;
}

export interface AppSettings {
  patternMode: PatternMode;
  gridType: GridType;
  zoom: number;
  brushId: BrushId;
  brushSize: number;
  brushColor: string;
  backgroundColor: string;
  tileSize: number;
}

export interface PaletteColor {
  hex: string;
  rgb: [number, number, number];
  share: number;
}

export interface TileOffset {
  x: number;
  y: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  patternMode: 'repeat',
  gridType: 'square',
  zoom: 1,
  brushId: 'marker',
  brushSize: 18,
  brushColor: '#1a3a3a',
  backgroundColor: '#f3ebe0',
  tileSize: 256,
};

export const PATTERN_MODE_LABELS: Record<PatternMode, string> = {
  repeat: 'Повтор',
  'half-drop': 'Полусдвиг',
  brick: 'Кирпич',
};

export const GRID_TYPE_LABELS: Record<GridType, string> = {
  square: 'Квадрат',
  hexagon: 'Соты',
  diamond: 'Ромб',
};

export const MOCKUP_LABELS: Record<MockupKind, string> = {
  tshirt: 'Футболка',
  pillow: 'Подушка',
};
