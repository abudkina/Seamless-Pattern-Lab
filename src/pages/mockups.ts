import type { MockupKind } from '../types';
import { MOCKUP_LABELS } from '../types';
import { loadTileBlob } from '../core/storage/indexed';
import { loadSettings } from '../core/storage/local';
import { renderSeamlessPattern } from '../core/pattern/seamless';
import { renderMockup } from '../core/mockup/renderer';
import { downloadBlob } from '../core/export/exporter';
import { showError, showToast } from '../ui/toast';
import { navigate } from '../ui/router';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';

const TILE_KEY = 'current-tile';

export function mountMockups(root: HTMLElement): () => void {
  let kind: MockupKind = 'tshirt';
  let disposed = false;

  root.innerHTML = `
    <header class="topbar">
      <div class="brand">
        <p class="brand__mark">Seamless Pattern Lab</p>
        <p class="brand__tag">Мокапы мерча</p>
      </div>
      <nav class="topnav" aria-label="Основная навигация">
        <a href="#/" class="topnav__link" id="to-editor">Редактор</a>
        <a href="#/mockups" class="topnav__link is-active" aria-current="page">Мокапы</a>
      </nav>
    </header>

    <main id="основной-контент" class="mockups-layout">
      <aside class="panel" aria-label="Выбор мокапа">
        <h2>Изделие</h2>
        <div class="mockup-switch" role="group" aria-label="Тип мокапа">
          ${(Object.keys(MOCKUP_LABELS) as MockupKind[])
            .map(
              (key) => `
            <button
              type="button"
              class="btn ${key === kind ? 'btn--primary' : 'btn--ghost'} mockup-kind"
              data-kind="${key}"
              aria-pressed="${key === kind}"
              aria-label="${MOCKUP_LABELS[key]}"
            >${MOCKUP_LABELS[key]}</button>`,
            )
            .join('')}
        </div>
        <p class="muted">Паттерн берётся из редактора (локальное хранилище).</p>
        <button type="button" class="btn btn--ghost" id="refresh-mockup" aria-label="Обновить">Обновить</button>
        <button type="button" class="btn btn--primary" id="download-mockup" aria-label="Скачать PNG">Скачать PNG</button>
        <button type="button" class="btn btn--ghost" id="back-editor" aria-label="В редактор">В редактор</button>
      </aside>
      <section class="mockup-stage" aria-label="Предпросмотр мокапа">
        <h2 id="mockup-title">${MOCKUP_LABELS[kind]}</h2>
        <div id="mockup-canvas-host" class="mockup-canvas-host"></div>
      </section>
    </main>
  `;

  const host = root.querySelector<HTMLElement>('#mockup-canvas-host')!;
  const title = root.querySelector<HTMLElement>('#mockup-title')!;

  const render = async () => {
    if (disposed) return;
    try {
      const settings = loadSettings();
      const blob = await loadTileBlob(TILE_KEY);
      let tile: HTMLCanvasElement | ImageBitmap;

      if (blob) {
        tile = await createImageBitmap(blob);
      } else {
        // Заглушка, если ещё ничего не нарисовано
        const c = document.createElement('canvas');
        c.width = settings.tileSize;
        c.height = settings.tileSize;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = settings.backgroundColor;
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = settings.brushColor;
        ctx.beginPath();
        ctx.arc(c.width / 2, c.height / 2, 40, 0, Math.PI * 2);
        ctx.fill();
        tile = c;
      }

      const pattern = renderSeamlessPattern({
        tile: tile as CanvasImageSource,
        tileSize: settings.tileSize,
        width: 512,
        height: 512,
        mode: settings.patternMode,
        grid: settings.gridType,
        zoom: 1,
        background: settings.backgroundColor,
      });

      if ('close' in tile) tile.close();

      const mock = await renderMockup(pattern as CanvasImageSource, kind, 520);
      mock.className = 'mockup-result';
      mock.setAttribute('aria-label', `Мокап: ${MOCKUP_LABELS[kind]}`);
      host.replaceChildren(mock);
    } catch (error) {
      logger.error('Ошибка мокапа', error);
      showError(error, 'Не удалось построить мокап');
      host.innerHTML = '<p class="error-text">Не удалось построить мокап. Вернитесь в редактор и сохраните паттерн.</p>';
    }
  };

  root.querySelectorAll<HTMLButtonElement>('.mockup-kind').forEach((btn) => {
    btn.addEventListener('click', () => {
      kind = btn.dataset.kind as MockupKind;
      root.querySelectorAll<HTMLButtonElement>('.mockup-kind').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('btn--primary', active);
        b.classList.toggle('btn--ghost', !active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      title.textContent = MOCKUP_LABELS[kind];
      void render();
    });
  });

  root.querySelector('#refresh-mockup')?.addEventListener('click', () => {
    void render();
    showToast('Мокап обновлён', 'info');
  });

  root.querySelector('#download-mockup')?.addEventListener('click', async () => {
    try {
      const canvas = host.querySelector('canvas');
      if (!canvas) throw new AppError('MOCKUP_EMPTY', 'Сначала дождитесь отрисовки мокапа');
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => {
          if (!b) reject(new AppError('MOCKUP_BLOB', 'Не удалось сохранить мокап'));
          else resolve(b);
        }, 'image/png');
      });
      downloadBlob(blob, `мокап-${kind}-${Date.now()}.png`);
      showToast('Мокап скачан', 'success');
    } catch (error) {
      showError(error);
    }
  });

  root.querySelector('#back-editor')?.addEventListener('click', () => navigate('editor'));
  root.querySelector('#to-editor')?.addEventListener('click', (e) => {
    e.preventDefault();
    navigate('editor');
  });

  void render();

  return () => {
    disposed = true;
  };
}
