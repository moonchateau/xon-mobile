/**
 * Renders the app icons from the mockup's favicon (the yellow pixel invader
 * on navy) using headless Chrome. Run: `node scripts/make-icons.mjs`
 */
import { chromium } from 'playwright-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = (f) => path.join(root, 'assets', 'images', f);

const NAVY = '#121829';
const YELLOW = '#FFC531';
// Path copied from d:\id-jobstreet\index.html favicon (viewBox 0 0 64 64).
const INVADER = 'M14 16h8v8h-8zM42 16h8v8h-8zM22 24h8v8h-8zM34 24h8v8h-8zM28 32h8v0h-8zM22 32h20v8H22zM14 40h8v8h-8zM42 40h8v8h-8z';

/** scale: how much of the canvas the 64-unit artboard covers (1 = full). */
function svg({ size, bg, fg, rx = 0, scale = 1 }) {
  const box = 64 / scale;
  const off = (box - 64) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-off} ${-off} ${box} ${box}" shape-rendering="crispEdges">
    ${bg ? `<rect x="${-off}" y="${-off}" width="${box}" height="${box}" rx="${rx}" fill="${bg}"/>` : ''}
    ${fg ? `<path fill="${fg}" d="${INVADER}"/>` : ''}
  </svg>`;
}

const jobs = [
  // iOS / generic icon: full-bleed navy square (the OS rounds the corners).
  ['icon.png', svg({ size: 1024, bg: NAVY, fg: YELLOW })],
  // Splash: invader only, on the splash backgroundColor from app.json.
  ['splash-icon.png', svg({ size: 512, fg: YELLOW })],
  // Android adaptive icon: keep the art inside the 66% safe zone.
  ['android-icon-foreground.png', svg({ size: 1024, fg: YELLOW, scale: 0.72 })],
  ['android-icon-background.png', svg({ size: 1024, bg: NAVY })],
  ['android-icon-monochrome.png', svg({ size: 1024, fg: '#FFFFFF', scale: 0.72 })],
  // Web favicon: identical to the mockup's.
  ['favicon.png', svg({ size: 48, bg: NAVY, fg: YELLOW, rx: 14 })],
];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
for (const [file, markup] of jobs) {
  const size = Number(/width="(\d+)"/.exec(markup)[1]);
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${markup}</body></html>`);
  await page.locator('svg').screenshot({ path: out(file), omitBackground: true });
  console.log('wrote', file);
}
await browser.close();
