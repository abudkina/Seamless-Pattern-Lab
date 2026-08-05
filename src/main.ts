import '@fontsource/manrope/cyrillic-400.css';
import '@fontsource/manrope/cyrillic-600.css';
import '@fontsource/manrope/cyrillic-700.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/unbounded/cyrillic-500.css';
import '@fontsource/unbounded/cyrillic-700.css';
import '@fontsource/unbounded/latin-500.css';
import '@fontsource/unbounded/latin-700.css';
import './style.css';
import { getRoute, onRouteChange } from './ui/router';
import { mountEditor } from './pages/editor';
import { mountMockups } from './pages/mockups';
import { logger } from './utils/logger';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('Корневой элемент приложения не найден');
}

let dispose: (() => void) | null = null;

function render(): void {
  dispose?.();
  dispose = null;
  const route = getRoute();
  logger.info(`Открыт раздел: ${route === 'editor' ? 'редактор' : 'мокапы'}`);
  dispose = route === 'mockups' ? mountMockups(app!) : mountEditor(app!);
}

render();
onRouteChange(render);
