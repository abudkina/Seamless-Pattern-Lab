import type { AppSettings } from '../../types';
import { DEFAULT_SETTINGS } from '../../types';
import { AppError } from '../../utils/errors';
import { logger } from '../../utils/logger';

const SETTINGS_KEY = 'spl-settings-v1';

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch (error) {
    logger.warn('Не удалось прочитать настройки, используем значения по умолчанию', error);
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    throw new AppError('STORAGE_SETTINGS', 'Не удалось сохранить настройки в браузере', error);
  }
}
