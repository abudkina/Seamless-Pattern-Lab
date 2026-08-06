# Seamless Pattern Lab

Рисовалка бесшовных текстур для мерч-дизайнеров и текстильщиков.

Рисуете в центре — паттерн мгновенно повторяется как обои. Меняйте раппорт (повтор / полусдвиг / кирпич) и сетку (квадрат / соты / ромб), смотрите мокап футболки или подушки, экспортируйте PNG/JPG.

![Редактор Seamless Pattern Lab](docs/screenshots/editor-hero.png)

![Демо живого повтора](docs/demo.gif.svg)

![Страница мокапов](docs/screenshots/mockups-hero.png)

## Возможности

- Живой холст с бесшовным wrap по краям тайла
- Типы раппорта: **Повтор**, **Полусдвиг**, **Кирпич**
- Сетки: **Квадрат**, **Соты**, **Ромб**
- Слайдер масштаба предпросмотра
- Библиотека фактурных кистей: маркер, карандаш, мягкая кисть, аэрограф, чернила, мел
- Автопалитра из загруженного референса
- Страница **Мокапы** (футболка / подушка)
- Экспорт PNG и JPG
- Встраивание в Shopify как кастомизатор принтов (без бэкенда)
- Данные только в LocalStorage / IndexedDB

## Скриншоты интерфейса

| Рабочий стол (1440) | Мобильный (320) |
| --- | --- |
| ![desktop](docs/screenshots/editor-desktop.png) | ![mobile](docs/screenshots/editor-mobile-320.png) |

## Онлайн-демо

https://abudkina.github.io/Seamless-Pattern-Lab/

## Быстрый старт

```bash
npm install
npm run dev
```

Откройте http://127.0.0.1:5173/

Сборка статики:

```bash
npm run build
npm run preview
```

Можно открыть собранный `dist/index.html` как статику (относительные пути `base: './'`).

## Тесты

```bash
npm test
npm run test:e2e
```

## Shopify (без бэкенда)

После экспорта/рисовании доступен мост:

```js
window.SeamlessPatternLab.exportForShopify().then((payload) => {
  // payload.dataUrl — PNG тайла
});

window.addEventListener('spl:pattern-ready', (e) => {
  console.info(e.detail);
});
```

## Структура

```
src/
  core/          # паттерны, кисти, палитра, экспорт, мокапы, хранилище
  pages/         # редактор и мокапы
  workers/       # Web Workers (паттерн, палитра)
  ui/            # роутер, тосты
  shopify/       # клиентский мост
tests/
  unit/          # Vitest
  e2e/           # Playwright
```

## Лицензия

MIT
