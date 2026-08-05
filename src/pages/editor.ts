import type {
  AppSettings,
  BrushId,
  ExportFormat,
  GridType,
  PaletteColor,
  PatternMode,
  StrokePoint,
} from '../types';
import {
  GRID_TYPE_LABELS,
  PATTERN_MODE_LABELS,
} from '../types';
import { DrawingEngine } from '../core/canvas/drawing-engine';
import { BRUSH_LIST, getBrush } from '../core/brushes/library';
import { exportPattern, downloadBlob } from '../core/export/exporter';
import { renderSeamlessPattern, blitToCanvas } from '../core/pattern/seamless';
import { imageToSampleData, extractPaletteFromImageData } from '../core/palette/extractor';
import { loadSettings, saveSettings } from '../core/storage/local';
import { loadTileBlob, saveTileBlob } from '../core/storage/indexed';
import { renderMockup } from '../core/mockup/renderer';
import { installShopifyBridge, notifyShopify } from '../shopify/embed';
import { showError, showToast } from '../ui/toast';
import { navigate } from '../ui/router';
import { validateHexColor, validateImageFile, clamp } from '../utils/validation';
import { logger } from '../utils/logger';
import { toUserMessage } from '../utils/errors';
import PatternWorker from '../workers/pattern.worker.ts?worker';
import PaletteWorker from '../workers/palette.worker.ts?worker';

const TILE_KEY = 'current-tile';

export function mountEditor(root: HTMLElement): () => void {
  const settings = loadSettings();
  const engine = new DrawingEngine(settings.tileSize, settings.backgroundColor);
  let disposed = false;
  let previewRaf = 0;
  let patternWorker: Worker | null = null;
  let paletteWorker: Worker | null = null;
  let palette: PaletteColor[] = [];
  let miniMockupTimer = 0;

  try {
    patternWorker = new PatternWorker();
    paletteWorker = new PaletteWorker();
  } catch (error) {
    logger.warn('Воркеры недоступны, используем основной поток', error);
  }

  root.innerHTML = buildEditorMarkup(settings);
  const els = bindElements(root);
  els.tileStage.appendChild(engine.canvas);

  void restoreTile(engine);
  updateBrushMeta(els, settings.brushId);
  schedulePreview();
  scheduleMiniMockup();

  installShopifyBridge(async () => {
    try {
      const dataUrl = engine.toDataURL('image/png');
      return {
        dataUrl,
        width: engine.size,
        height: engine.size,
        mode: settings.patternMode,
        grid: settings.gridType,
      };
    } catch {
      return null;
    }
  });

  const persist = () => {
    try {
      saveSettings(settings);
    } catch (error) {
      showError(error);
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const point = toTilePoint(event, engine.canvas);
    engine.canvas.setPointerCapture(event.pointerId);
    engine.beginStroke(point, settings.brushId, settings.brushColor, settings.brushSize);
    schedulePreview();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!engine.isDrawing()) return;
    const point = toTilePoint(event, engine.canvas);
    engine.moveStroke(point, settings.brushId, settings.brushColor, settings.brushSize);
    schedulePreview();
  };

  const onPointerUp = async () => {
    if (!engine.isDrawing()) return;
    engine.endStroke();
    schedulePreview();
    scheduleMiniMockup();
    try {
      const blob = await engine.toBlob();
      await saveTileBlob(TILE_KEY, blob);
      notifyShopify({
        dataUrl: engine.toDataURL('image/png'),
        width: engine.size,
        height: engine.size,
        mode: settings.patternMode,
        grid: settings.gridType,
      });
    } catch (error) {
      showError(error, 'Не удалось сохранить рисунок');
    }
  };

  engine.canvas.addEventListener('pointerdown', onPointerDown);
  engine.canvas.addEventListener('pointermove', onPointerMove);
  engine.canvas.addEventListener('pointerup', onPointerUp);
  engine.canvas.addEventListener('pointercancel', onPointerUp);

  els.patternMode.addEventListener('change', () => {
    settings.patternMode = els.patternMode.value as PatternMode;
    persist();
    schedulePreview();
    scheduleMiniMockup();
  });

  els.gridType.addEventListener('change', () => {
    settings.gridType = els.gridType.value as GridType;
    persist();
    schedulePreview();
    scheduleMiniMockup();
  });

  els.zoom.addEventListener('input', () => {
    settings.zoom = clamp(Number(els.zoom.value) / 100, 0.25, 3);
    els.zoomValue.textContent = `${Math.round(settings.zoom * 100)}%`;
    persist();
    schedulePreview();
  });

  els.brushSize.addEventListener('input', () => {
    settings.brushSize = clamp(Number(els.brushSize.value), 2, 80);
    els.brushSizeValue.textContent = `${settings.brushSize} пкс`;
    persist();
  });

  els.brushColor.addEventListener('input', () => {
    try {
      settings.brushColor = validateHexColor(els.brushColor.value);
      persist();
    } catch (error) {
      showError(error);
    }
  });

  els.bgColor.addEventListener('change', () => {
    try {
      settings.backgroundColor = validateHexColor(els.bgColor.value);
      engine.setBackground(settings.backgroundColor);
      persist();
    } catch (error) {
      showError(error);
    }
  });

  els.brushList.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-brush]');
    if (!btn?.dataset.brush) return;
    settings.brushId = btn.dataset.brush as BrushId;
    root.querySelectorAll('[data-brush]').forEach((node) => {
      node.classList.toggle('is-active', node === btn);
      node.setAttribute('aria-pressed', node === btn ? 'true' : 'false');
    });
    updateBrushMeta(els, settings.brushId);
    persist();
  });

  els.clearBtn.addEventListener('click', async () => {
    engine.clear();
    schedulePreview();
    scheduleMiniMockup();
    try {
      await saveTileBlob(TILE_KEY, await engine.toBlob());
      showToast('Холст очищен', 'success');
    } catch (error) {
      showError(error);
    }
  });

  els.exportPng.addEventListener('click', () => void doExport('png'));
  els.exportJpg.addEventListener('click', () => void doExport('jpg'));

  els.refInput.addEventListener('change', () => {
    void handleReference(els.refInput.files?.[0] ?? null);
  });

  els.loadImageBtn.addEventListener('click', () => els.refInput.click());

  els.mockupsLink.addEventListener('click', (event) => {
    event.preventDefault();
    navigate('mockups');
  });

  const onResize = () => schedulePreview();
  window.addEventListener('resize', onResize);

  async function doExport(format: ExportFormat): Promise<void> {
    try {
      const result = await exportPattern({
        tile: engine.canvas,
        tileSize: engine.size,
        mode: settings.patternMode,
        grid: settings.gridType,
        zoom: 1,
        format,
        outputSize: 1024,
        background: settings.backgroundColor,
      });
      downloadBlob(result.blob, result.filename);
      showToast(`Файл сохранён: ${result.filename}`, 'success');
    } catch (error) {
      showError(error, 'Не удалось экспортировать изображение');
    }
  }

  async function handleReference(file: File | null | undefined): Promise<void> {
    if (!file) return;
    try {
      validateImageFile(file);
      const bitmap = await createImageBitmap(file);
      await engine.loadImage(bitmap);
      bitmap.close();
      schedulePreview();
      scheduleMiniMockup();
      await saveTileBlob(TILE_KEY, await engine.toBlob());

      const sample = await imageToSampleData(engine.canvas);
      if (paletteWorker) {
        paletteWorker.onmessage = (event: MessageEvent) => {
          if (event.data?.type === 'palette') {
            palette = event.data.colors as PaletteColor[];
            renderPalette(els.palette, palette, (hex) => {
              settings.brushColor = hex;
              els.brushColor.value = hex;
              persist();
            });
            showToast('Палитра извлечена из референса', 'success');
          } else if (event.data?.type === 'error') {
            showToast(event.data.message ?? 'Ошибка палитры', 'error');
          }
        };
        paletteWorker.postMessage({ type: 'extract', imageData: sample, maxColors: 6 });
      } else {
        palette = extractPaletteFromImageData(sample, 6);
        renderPalette(els.palette, palette, (hex) => {
          settings.brushColor = hex;
          els.brushColor.value = hex;
          persist();
        });
        showToast('Палитра извлечена из референса', 'success');
      }
    } catch (error) {
      showError(error, 'Не удалось загрузить референс');
    } finally {
      els.refInput.value = '';
    }
  }

  function schedulePreview(): void {
    if (disposed) return;
    cancelAnimationFrame(previewRaf);
    previewRaf = requestAnimationFrame(() => {
      void updatePreview();
    });
  }

  async function updatePreview(): Promise<void> {
    if (disposed) return;
    const canvas = els.preview;
    const rect = canvas.parentElement?.getBoundingClientRect();
    const width = Math.max(200, Math.floor(rect?.width ?? 400));
    const height = Math.max(200, Math.floor(rect?.height ?? 400));

    try {
      if (patternWorker && typeof createImageBitmap === 'function') {
        const tileBitmap = await createImageBitmap(engine.canvas);
        await new Promise<void>((resolve) => {
          if (!patternWorker) {
            resolve();
            return;
          }
          const onMessage = async (event: MessageEvent) => {
            patternWorker?.removeEventListener('message', onMessage);
            if (event.data?.type === 'rendered') {
              const bmp = event.data.bitmap as ImageBitmap;
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              ctx?.clearRect(0, 0, width, height);
              ctx?.drawImage(bmp, 0, 0);
              bmp.close();
            } else if (event.data?.type === 'error') {
              logger.warn(event.data.message);
              fallbackPreview(width, height);
            }
            resolve();
          };
          patternWorker.addEventListener('message', onMessage);
          patternWorker.postMessage(
            {
              type: 'render',
              tileBitmap,
              tileSize: engine.size,
              width,
              height,
              mode: settings.patternMode,
              grid: settings.gridType,
              zoom: settings.zoom,
              background: settings.backgroundColor,
            },
            [tileBitmap],
          );
        });
      } else {
        fallbackPreview(width, height);
      }
    } catch (error) {
      logger.warn('Превью через воркер не удалось', error);
      fallbackPreview(width, height);
    }
  }

  function fallbackPreview(width: number, height: number): void {
    try {
      const rendered = renderSeamlessPattern({
        tile: engine.canvas,
        tileSize: engine.size,
        width,
        height,
        mode: settings.patternMode,
        grid: settings.gridType,
        zoom: settings.zoom,
        background: settings.backgroundColor,
      });
      void blitToCanvas(rendered, els.preview);
    } catch (error) {
      showError(error, 'Ошибка отрисовки превью');
    }
  }

  function scheduleMiniMockup(): void {
    window.clearTimeout(miniMockupTimer);
    miniMockupTimer = window.setTimeout(() => {
      void (async () => {
        try {
          const pattern = renderSeamlessPattern({
            tile: engine.canvas,
            tileSize: engine.size,
            width: 256,
            height: 256,
            mode: settings.patternMode,
            grid: settings.gridType,
            zoom: 1,
            background: settings.backgroundColor,
          });
          const mock = await renderMockup(pattern as CanvasImageSource, 'tshirt', 220);
          els.miniMockup.replaceChildren(mock);
          mock.className = 'mini-mockup-canvas';
          mock.setAttribute('aria-label', 'Мини-мокап футболки');
        } catch (error) {
          logger.warn('Мини-мокап недоступен', toUserMessage(error));
        }
      })();
    }, 180);
  }

  return () => {
    disposed = true;
    cancelAnimationFrame(previewRaf);
    window.clearTimeout(miniMockupTimer);
    window.removeEventListener('resize', onResize);
    engine.canvas.removeEventListener('pointerdown', onPointerDown);
    engine.canvas.removeEventListener('pointermove', onPointerMove);
    engine.canvas.removeEventListener('pointerup', onPointerUp);
    engine.canvas.removeEventListener('pointercancel', onPointerUp);
    patternWorker?.terminate();
    paletteWorker?.terminate();
  };
}

async function restoreTile(engine: DrawingEngine): Promise<void> {
  try {
    const blob = await loadTileBlob(TILE_KEY);
    if (!blob) return;
    const bitmap = await createImageBitmap(blob);
    await engine.loadImage(bitmap);
    bitmap.close();
  } catch (error) {
    logger.warn('Не удалось восстановить холст', error);
  }
}

function toTilePoint(event: PointerEvent, canvas: HTMLCanvasElement): StrokePoint {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  const pressure = event.pressure > 0 ? event.pressure : 0.7;
  return { x, y, pressure };
}

function updateBrushMeta(
  els: ReturnType<typeof bindElements>,
  brushId: BrushId,
): void {
  const brush = getBrush(brushId);
  els.brushName.textContent = brush.name;
  els.brushDesc.textContent = brush.description;
}

function renderPalette(
  host: HTMLElement,
  colors: PaletteColor[],
  onPick: (hex: string) => void,
): void {
  host.replaceChildren();
  if (colors.length === 0) {
    host.innerHTML = '<p class="muted">Загрузите референс — палитра появится здесь</p>';
    return;
  }
  for (const color of colors) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch';
    btn.style.background = color.hex;
    btn.title = `Выбрать цвет ${color.hex}`;
    btn.setAttribute('aria-label', `Цвет ${color.hex}`);
    btn.addEventListener('click', () => onPick(color.hex));
    host.appendChild(btn);
  }
}

function bindElements(root: HTMLElement) {
  return {
    tileStage: root.querySelector<HTMLElement>('#tile-stage')!,
    preview: root.querySelector<HTMLCanvasElement>('#pattern-preview')!,
    patternMode: root.querySelector<HTMLSelectElement>('#pattern-mode')!,
    gridType: root.querySelector<HTMLSelectElement>('#grid-type')!,
    zoom: root.querySelector<HTMLInputElement>('#zoom')!,
    zoomValue: root.querySelector<HTMLElement>('#zoom-value')!,
    brushSize: root.querySelector<HTMLInputElement>('#brush-size')!,
    brushSizeValue: root.querySelector<HTMLElement>('#brush-size-value')!,
    brushColor: root.querySelector<HTMLInputElement>('#brush-color')!,
    bgColor: root.querySelector<HTMLInputElement>('#bg-color')!,
    brushList: root.querySelector<HTMLElement>('#brush-list')!,
    brushName: root.querySelector<HTMLElement>('#brush-name')!,
    brushDesc: root.querySelector<HTMLElement>('#brush-desc')!,
    clearBtn: root.querySelector<HTMLButtonElement>('#clear-canvas')!,
    exportPng: root.querySelector<HTMLButtonElement>('#export-png')!,
    exportJpg: root.querySelector<HTMLButtonElement>('#export-jpg')!,
    refInput: root.querySelector<HTMLInputElement>('#ref-input')!,
    loadImageBtn: root.querySelector<HTMLButtonElement>('#load-image')!,
    palette: root.querySelector<HTMLElement>('#palette')!,
    mockupsLink: root.querySelector<HTMLAnchorElement>('#to-mockups')!,
    miniMockup: root.querySelector<HTMLElement>('#mini-mockup')!,
  };
}

function buildEditorMarkup(settings: AppSettings): string {
  const modeOptions = (Object.keys(PATTERN_MODE_LABELS) as PatternMode[])
    .map(
      (key) =>
        `<option value="${key}" ${settings.patternMode === key ? 'selected' : ''}>${PATTERN_MODE_LABELS[key]}</option>`,
    )
    .join('');

  const gridOptions = (Object.keys(GRID_TYPE_LABELS) as GridType[])
    .map(
      (key) =>
        `<option value="${key}" ${settings.gridType === key ? 'selected' : ''}>${GRID_TYPE_LABELS[key]}</option>`,
    )
    .join('');

  const brushes = BRUSH_LIST.map(
    (brush) => `
      <button
        type="button"
        class="brush-card ${settings.brushId === brush.id ? 'is-active' : ''}"
        data-brush="${brush.id}"
        aria-pressed="${settings.brushId === brush.id}"
        aria-label="Кисть: ${brush.name}"
      >
        <span class="brush-card__name">${brush.name}</span>
      </button>`,
  ).join('');

  return `
    <header class="topbar">
      <div class="brand">
        <p class="brand__mark">Seamless Pattern Lab</p>
        <p class="brand__tag">Живые бесшовные текстуры</p>
      </div>
      <nav class="topnav" aria-label="Основная навигация">
        <a href="#/" class="topnav__link is-active" aria-current="page">Редактор</a>
        <a href="#/mockups" class="topnav__link" id="to-mockups">Мокапы</a>
      </nav>
    </header>

    <main id="основной-контент" class="editor-layout">
      <aside class="panel panel--tools" aria-label="Инструменты">
        <section class="panel__block">
          <h2>Тип паттерна</h2>
          <label class="field">
            <span>Раппорт</span>
            <select id="pattern-mode" aria-label="Тип раппорта">${modeOptions}</select>
          </label>
          <label class="field">
            <span>Сетка</span>
            <select id="grid-type" aria-label="Тип сетки">${gridOptions}</select>
          </label>
          <label class="field">
            <span>Масштаб <strong id="zoom-value">${Math.round(settings.zoom * 100)}%</strong></span>
            <input id="zoom" type="range" min="25" max="300" value="${Math.round(settings.zoom * 100)}" aria-label="Масштаб паттерна" />
          </label>
        </section>

        <section class="panel__block">
          <h2>Библиотека кистей</h2>
          <div id="brush-list" class="brush-grid">${brushes}</div>
          <p class="brush-meta"><strong id="brush-name"></strong> — <span id="brush-desc"></span></p>
          <label class="field">
            <span>Размер <strong id="brush-size-value">${settings.brushSize} пкс</strong></span>
            <input id="brush-size" type="range" min="2" max="80" value="${settings.brushSize}" aria-label="Размер кисти" />
          </label>
          <div class="color-row">
            <label class="field field--inline">
              <span>Цвет</span>
              <input id="brush-color" type="color" value="${settings.brushColor}" aria-label="Цвет кисти" />
            </label>
            <label class="field field--inline">
              <span>Фон</span>
              <input id="bg-color" type="color" value="${settings.backgroundColor}" aria-label="Цвет фона тайла" />
            </label>
          </div>
        </section>

        <section class="panel__block">
          <h2>Референс и палитра</h2>
          <input id="ref-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden />
          <button type="button" class="btn btn--ghost" id="load-image" aria-label="Загрузить референс">Загрузить референс</button>
          <div id="palette" class="palette" aria-label="Автопалитра">
            <p class="muted">Загрузите референс — палитра появится здесь</p>
          </div>
        </section>

        <section class="panel__block panel__actions">
          <button type="button" class="btn btn--ghost" id="clear-canvas" aria-label="Очистить">Очистить</button>
          <button type="button" class="btn btn--primary" id="export-png" aria-label="Экспорт PNG">Экспорт PNG</button>
          <button type="button" class="btn btn--primary" id="export-jpg" aria-label="Экспорт JPG">Экспорт JPG</button>
        </section>
      </aside>

      <section class="workspace" aria-label="Рабочая область">
        <div class="workspace__draw">
          <h2 class="visually-hidden">Рисование тайла</h2>
          <div id="tile-stage" class="tile-stage"></div>
          <p class="hint">Рисуйте в центре — края склеиваются автоматически</p>
        </div>
        <div class="workspace__preview">
          <h2>Живой повтор</h2>
          <div class="preview-frame">
            <canvas id="pattern-preview" aria-label="Предпросмотр бесшовного паттерна"></canvas>
          </div>
          <div class="mini-mockup-wrap">
            <h3>Мокап футболки</h3>
            <div id="mini-mockup" class="mini-mockup"></div>
            <a class="text-link" href="#/mockups">Открыть страницу мокапов</a>
          </div>
        </div>
      </section>
    </main>
  `;
}
