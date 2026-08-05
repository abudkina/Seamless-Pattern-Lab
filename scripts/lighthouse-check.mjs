/**
 * Аудит Lighthouse для собранного dist.
 * Запуск: npm run build && npm run lighthouse
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = join(process.cwd(), 'dist');

if (!existsSync(dist)) {
  process.stderr.write('Сначала выполните npm run build\n');
  process.exit(1);
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

const server = createServer((req, res) => {
  const url = req.url === '/' ? '/index.html' : (req.url ?? '/index.html');
  const filePath = join(dist, decodeURIComponent((url.split('?')[0] ?? '/index.html').replace(/^\//, '')));
  try {
    const data = readFileSync(filePath);
    const type = mime[extname(filePath)] ?? 'application/octet-stream';
    const accept = req.headers['accept-encoding'] ?? '';
    if (accept.includes('gzip') && (type.includes('text') || type.includes('javascript') || type.includes('json'))) {
      const gz = gzipSync(data);
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Encoding': 'gzip',
        'Cache-Control': 'public, max-age=600',
      });
      res.end(gz);
      return;
    }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=600' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Не найдено');
  }
});

server.listen(4173, '127.0.0.1', () => {
  const child = spawn(
    'npx',
    [
      'lighthouse',
      'http://127.0.0.1:4173',
      '--preset=desktop',
      '--only-categories=performance,accessibility,best-practices',
      '--chrome-flags=--headless --no-sandbox',
      '--output=json',
      '--output-path=./lighthouse-report.json',
      '--quiet',
    ],
    { stdio: 'inherit', shell: true },
  );

  child.on('exit', (code) => {
    server.close();
    if (code !== 0) {
      process.stderr.write('Lighthouse завершился с ошибкой\n');
      process.exit(code ?? 1);
    }
    try {
      const report = JSON.parse(readFileSync('./lighthouse-report.json', 'utf8'));
      const cats = report.categories;
      const perf = Math.round((cats.performance?.score ?? 0) * 100);
      const a11y = Math.round((cats.accessibility?.score ?? 0) * 100);
      const bp = Math.round((cats['best-practices']?.score ?? 0) * 100);
      process.stdout.write(`Performance: ${perf}\nAccessibility: ${a11y}\nBest Practices: ${bp}\n`);
      if (perf < 90 || a11y < 95 || bp < 95) {
        process.stderr.write('Метрики ниже порога ТЗ\n');
        process.exit(1);
      }
      process.exit(0);
    } catch (error) {
      process.stderr.write(String(error));
      process.exit(1);
    }
  });
});
