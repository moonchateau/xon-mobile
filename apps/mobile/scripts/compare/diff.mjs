/**
 * Pixel diff of the last comparison run: for each screen, the share of
 * differing pixels and the y-bands (CSS px) where mockup and app disagree.
 *   node scripts/compare/diff.mjs [names…]
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
const only = process.argv.slice(2);
const names = fs
  .readdirSync(OUT)
  .filter((f) => f.endsWith('.mockup.png'))
  .map((f) => f.replace('.mockup.png', ''))
  .filter((n) => !only.length || only.some((o) => n === o || n.startsWith(o + '-')));

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
for (const n of names) {
  const a = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, `${n}.mockup.png`)).toString('base64');
  const b = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, `${n}.app.png`)).toString('base64');
  const r = await page.evaluate(
    async ([a, b]) => {
      const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const w = Math.min(ia.width, ib.width), h = Math.min(ia.height, ib.height);
      const px = (img) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
      const da = px(ia), db = px(ib);
      let diff = 0; const rows = new Array(h).fill(0);
      for (let i = 0; i < w * h; i++) {
        const d = Math.abs(da[i * 4] - db[i * 4]) + Math.abs(da[i * 4 + 1] - db[i * 4 + 1]) + Math.abs(da[i * 4 + 2] - db[i * 4 + 2]);
        if (d > 60) { diff++; rows[Math.floor(i / w)]++; }
      }
      // Bands of rows where more than 0.5% of the row differs, in CSS px (DPR 2).
      const bands = []; let start = -1;
      for (let y = 0; y <= h; y++) {
        const bad = y < h && rows[y] > w * 0.005;
        if (bad && start < 0) start = y;
        if (!bad && start >= 0) { if (y - start > 2) bands.push([Math.round(start / 2), Math.round(y / 2)]); start = -1; }
      }
      return { pct: ((diff / (w * h)) * 100).toFixed(2), bands };
    },
    [a, b],
  );
  console.log(`${n.padEnd(14)} ${r.pct.padStart(6)}% differ  ${r.bands.map(([s, e]) => `${s}-${e}`).join(' ')}`);
}
await browser.close();
