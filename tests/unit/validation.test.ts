import { describe, expect, it } from 'vitest';
import {
  clamp,
  validateHexColor,
  validateHttpUrl,
  validateImageFile,
} from '../../src/utils/validation';
import { AppError } from '../../src/utils/errors';

describe('валидация', () => {
  it('проверяет hex-цвет', () => {
    expect(validateHexColor('#AaBbCc')).toBe('#aabbcc');
    expect(() => validateHexColor('red')).toThrow(AppError);
  });

  it('проверяет http url', () => {
    expect(validateHttpUrl('https://example.com/a').hostname).toBe('example.com');
    expect(() => validateHttpUrl('ftp://x')).toThrow(AppError);
    expect(() => validateHttpUrl('не ссылка')).toThrow(AppError);
  });

  it('проверяет файл изображения', () => {
    const ok = new File([new Uint8Array([1, 2, 3])], 'a.png', { type: 'image/png' });
    expect(() => validateImageFile(ok)).not.toThrow();

    const bad = new File([new Uint8Array([1])], 'a.txt', { type: 'text/plain' });
    expect(() => validateImageFile(bad)).toThrow(AppError);
  });

  it('ограничивает число диапазоном', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clamp(Number.NaN, 0, 3)).toBe(0);
  });
});
