import { AppError } from '../../utils/errors';
import { logger } from '../../utils/logger';

const DB_NAME = 'seamless-pattern-lab';
const DB_VERSION = 1;
const STORE = 'tiles';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(new AppError('IDB_OPEN', 'Не удалось открыть локальное хранилище', request.error));
  });
}

export async function saveTileBlob(key: string, blob: Blob): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(new AppError('IDB_WRITE', 'Не удалось сохранить холст', tx.error));
    });
    db.close();
  } catch (error) {
    logger.error('Ошибка записи IndexedDB', error);
    throw error instanceof AppError
      ? error
      : new AppError('IDB_WRITE', 'Не удалось сохранить холст', error);
  }
}

export async function loadTileBlob(key: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () =>
        reject(new AppError('IDB_READ', 'Не удалось загрузить холст', req.error));
    });
    db.close();
    return blob;
  } catch (error) {
    logger.warn('Ошибка чтения IndexedDB', error);
    return null;
  }
}

export async function clearTile(key: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new AppError('IDB_DELETE', 'Не удалось очистить холст', tx.error));
  });
  db.close();
}
