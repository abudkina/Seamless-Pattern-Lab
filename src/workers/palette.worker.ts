/// <reference lib="webworker" />

import { extractPaletteFromImageData } from '../core/palette/extractor';

export interface PaletteWorkerRequest {
  type: 'extract';
  imageData: ImageData;
  maxColors?: number;
}

self.onmessage = (event: MessageEvent<PaletteWorkerRequest>) => {
  const msg = event.data;
  if (msg.type !== 'extract') return;

  try {
    const colors = extractPaletteFromImageData(msg.imageData, msg.maxColors ?? 6);
    (self as DedicatedWorkerGlobalScope).postMessage({ type: 'palette', colors });
  } catch (error) {
    (self as DedicatedWorkerGlobalScope).postMessage({
      type: 'error',
      message: error instanceof Error ? error.message : 'Ошибка извлечения палитры',
    });
  }
};
