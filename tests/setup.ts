import { vi } from 'vitest';

class MockCtx {
  fillStyle = '#000';
  globalAlpha = 1;
  globalCompositeOperation = 'source-over';
  fillRect(): void {}
  clearRect(): void {}
  drawImage(): void {}
  beginPath(): void {}
  arc(): void {}
  fill(): void {}
  stroke(): void {}
  save(): void {}
  restore(): void {}
  createRadialGradient() {
    return {
      addColorStop(): void {},
    };
  }
  getImageData(sw: number, sh: number) {
    return {
      data: new Uint8ClampedArray(sw * sh * 4),
      width: sw,
      height: sh,
    };
  }
}

function patchCanvas(proto: { getContext: unknown; toBlob?: unknown; toDataURL?: unknown }): void {
  proto.getContext = vi.fn(() => new MockCtx());
  if ('toBlob' in proto || true) {
    (proto as { toBlob: unknown }).toBlob = (
      cb: (blob: Blob | null) => void,
      type = 'image/png',
    ) => {
      cb(new Blob([new Uint8Array([1, 2, 3])], { type }));
    };
  }
  (proto as { toDataURL: unknown }).toDataURL = () => 'data:image/png;base64,AAA';
}

patchCanvas(HTMLCanvasElement.prototype);

if (typeof OffscreenCanvas !== 'undefined') {
  patchCanvas(OffscreenCanvas.prototype as unknown as { getContext: unknown });
  OffscreenCanvas.prototype.convertToBlob = async function convertToBlob({
    type = 'image/png',
  }: { type?: string; quality?: number } = {}) {
    return new Blob([new Uint8Array([1, 2, 3])], { type });
  };
} else {
  // @ts-expect-error полифилл для тестов
  globalThis.OffscreenCanvas = class OffscreenCanvas {
    width: number;
    height: number;
    constructor(width: number, height: number) {
      this.width = width;
      this.height = height;
    }
    getContext() {
      return new MockCtx();
    }
    convertToBlob = async ({ type = 'image/png' }: { type?: string } = {}) =>
      new Blob([new Uint8Array([1, 2, 3])], { type });
  };
}
