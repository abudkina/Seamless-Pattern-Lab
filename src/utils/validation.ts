import { AppError } from './errors';

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 МБ

/** Проверка файла изображения перед загрузкой */
export function validateImageFile(file: File): void {
  if (!file) {
    throw new AppError('FILE_EMPTY', 'Файл не выбран');
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new AppError(
      'FILE_TYPE',
      'Неподдерживаемый формат. Допустимы: PNG, JPG, WEBP, GIF',
    );
  }
  if (file.size <= 0) {
    throw new AppError('FILE_CORRUPT', 'Файл повреждён или пуст');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new AppError('FILE_SIZE', 'Файл слишком большой. Максимум — 8 МБ');
  }
}

/** Проверка, что строка — валидный HTTP(S) URL */
export function validateHttpUrl(value: string): URL {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new AppError('URL_EMPTY', 'Введите адрес ссылки');
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new AppError('URL_INVALID', 'Некорректный адрес ссылки');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new AppError('URL_PROTOCOL', 'Ссылка должна начинаться с http:// или https://');
  }
  return url;
}

/** Проверка цвета #RRGGBB */
export function validateHexColor(value: string): string {
  const hex = value.trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    throw new AppError('COLOR_INVALID', 'Цвет должен быть в формате #RRGGBB');
  }
  return hex.toLowerCase();
}

/** Ограничение числа в диапазоне */
export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function isAllowedImageType(type: string): boolean {
  return ALLOWED_IMAGE_TYPES.has(type);
}

export { MAX_IMAGE_BYTES, ALLOWED_IMAGE_TYPES };
