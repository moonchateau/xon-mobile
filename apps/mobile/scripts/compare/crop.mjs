/** Crops a side-by-side comparison to a y-range (CSS px): node scripts/compare/crop.mjs <name> <y0> <y1> */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
const [name, y0, y1] = [process.argv[2], +process.argv[3], +process.argv[4]];
const b = await chromium.launch({ channel: 'chrome' });
const page = await b.newPage({ viewport: { width: 828, height: y1 - y0 }, deviceScaleFactor: 2 });
const img = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, f)).toString('base64');
await page.setContent(`<body style="margin:0;background:#000;display:flex;gap:48px;overflow:hidden">
  <div style="width:390px;height:${y1 - y0}px;overflow:hidden"><img src="${img(name + '.mockup.png')}" width="390" style="margin-top:-${y0}px"></div>
  <div style="width:390px;height:${y1 - y0}px;overflow:hidden"><img src="${img(name + '.app.png')}" width="390" style="margin-top:-${y0}px"></div></body>`);
const file = path.join(OUT, `${name}.crop.png`);
await page.screenshot({ path: file });
await b.close();
console.log(file);
