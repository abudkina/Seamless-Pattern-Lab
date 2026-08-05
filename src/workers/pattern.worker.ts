/// <reference lib="webworker" />

import { buildTilePlacements } from '../core/pattern/tiling';
import type { GridType, PatternMode } from '../types';

export interface PatternWorkerRequest {
  type: 'render';
  tileBitmap: ImageBitmap;
  tileSize: number;
  width: number;
  height: number;
  mode: PatternMode;
  grid: GridType;
  zoom: number;
  background?: string;
}

export interface PatternWorkerResponse {
  type: 'rendered';
  bitmap: ImageBitmap;
}

self.onmessage = async (event: MessageEvent<PatternWorkerRequest>) => {
  const msg = event.data;
  if (msg.type !== 'render') return;

  try {
    const canvas = new OffscreenCanvas(msg.width, msg.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Нет контекста OffscreenCanvas');
    }

    if (msg.background) {
      ctx.fillStyle = msg.background;
      ctx.fillRect(0, 0, msg.width, msg.height);
    } else {
      ctx.clearRect(0, 0, msg.width, msg.height);
    }

    const placements = buildTilePlacements(msg.width, msg.height, {
      mode: msg.mode,
      grid: msg.grid,
      tileWidth: msg.tileSize,
      tileHeight: msg.tileSize,
      zoom: msg.zoom,
    });

    for (const place of placements) {
      ctx.drawImage(msg.tileBitmap, place.x, place.y, place.width, place.height);
    }

    const bitmap = canvas.transferToImageBitmap();
    const response: PatternWorkerResponse = { type: 'rendered', bitmap };
    (self as DedicatedWorkerGlobalScope).postMessage(response, [bitmap]);
  } catch (error) {
    (self as DedicatedWorkerGlobalScope).postMessage({
      type: 'error',
      message: error instanceof Error ? error.message : 'Ошибка воркера паттерна',
    });
  } finally {
    msg.tileBitmap.close();
  }
};
