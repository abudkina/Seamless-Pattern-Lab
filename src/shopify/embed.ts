/**
 * Хелпер встраивания в Shopify как кастомизатор принтов (без бэкенда).
 * Магазин подключает скрипт и слушает событие готовности паттерна.
 */
export interface ShopifyPatternPayload {
  dataUrl: string;
  width: number;
  height: number;
  mode: string;
  grid: string;
}

declare global {
  interface Window {
    SeamlessPatternLab?: {
      exportForShopify: () => Promise<ShopifyPatternPayload | null>;
      onPatternReady?: (payload: ShopifyPatternPayload) => void;
    };
  }
}

export function installShopifyBridge(
  exporter: () => Promise<ShopifyPatternPayload | null>,
): void {
  window.SeamlessPatternLab = {
    exportForShopify: exporter,
    onPatternReady: window.SeamlessPatternLab?.onPatternReady,
  };
}

export function notifyShopify(payload: ShopifyPatternPayload): void {
  window.SeamlessPatternLab?.onPatternReady?.(payload);
  window.dispatchEvent(new CustomEvent('spl:pattern-ready', { detail: payload }));
}
