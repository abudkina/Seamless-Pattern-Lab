/** Простой логгер без console.log в прод-коде UI */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  message: string;
  time: string;
  details?: unknown;
}

const MAX_ENTRIES = 200;
const entries: LogEntry[] = [];
const isDev = import.meta.env.DEV;

function push(level: LogLevel, message: string, details?: unknown): void {
  const entry: LogEntry = {
    level,
    message,
    time: new Date().toISOString(),
    details,
  };
  entries.push(entry);
  if (entries.length > MAX_ENTRIES) {
    entries.shift();
  }

  if (!isDev) return;

  const payload = details === undefined ? [message] : [message, details];
  switch (level) {
    case 'debug':
      // eslint-disable-next-line no-console
      console.debug('[СПЛ]', ...payload);
      break;
    case 'info':
      // eslint-disable-next-line no-console
      console.info('[СПЛ]', ...payload);
      break;
    case 'warn':
      // eslint-disable-next-line no-console
      console.warn('[СПЛ]', ...payload);
      break;
    case 'error':
      // eslint-disable-next-line no-console
      console.error('[СПЛ]', ...payload);
      break;
  }
}

export const logger = {
  debug: (message: string, details?: unknown) => push('debug', message, details),
  info: (message: string, details?: unknown) => push('info', message, details),
  warn: (message: string, details?: unknown) => push('warn', message, details),
  error: (message: string, details?: unknown) => push('error', message, details),
  getEntries: (): readonly LogEntry[] => entries.slice(),
  clear: () => {
    entries.length = 0;
  },
};
