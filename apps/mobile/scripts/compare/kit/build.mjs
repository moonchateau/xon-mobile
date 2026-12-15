/**
 * Bundles kit/mockup.jsx (the reference gallery) against the mockup's own
 * source and node_modules, read-only from MOCKUP_SRC, and returns a
 * self-contained HTML page for one gallery page.
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const MOCKUP_SRC = process.env.MOCKUP_SRC ?? 'd:/id-jobstreet';

let bundle;
async function getBundle() {
  if (bundle) return bundle;
  const res = await build({
    entryPoints: [path.join(here, 'mockup.jsx')],
    bundle: true,
    write: false,
    format: 'iife',
    jsx: 'automatic',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    define: { 'process.env.NODE_ENV': '"production"' },
    alias: { '@mockup': path.join(MOCKUP_SRC, 'src') },
    logLevel: 'error',
    plugins: [
      {
        // One copy of React & co.: always resolve packages from the mockup's node_modules.
        name: 'mockup-packages',
        setup(b) {
          b.onResolve({ filter: /^(react|react-dom|react-router|react-router-dom|lucide-react)(\/.*)?$/ }, (args) => {
            if (args.pluginData?.fromPlugin) return undefined;
            return b.resolve(args.path, { kind: args.kind, resolveDir: MOCKUP_SRC, pluginData: { fromPlugin: true } });
          });
        },
      },
    ],
  });
  bundle = res.outputFiles[0].text;
  return bundle;
}

export async function kitHtml(page) {
  const css = fs.readFileSync(path.join(MOCKUP_SRC, 'src', 'styles.css'), 'utf8');
  const js = await getBundle();
  return `<!doctype html>
<html lang="id"><head><meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Silkscreen:wght@400;700&display=swap" rel="stylesheet" />
<style>${css}</style></head>
<body><div id="root"></div>
<script>window.KIT_PAGE = ${JSON.stringify(page)};</script>
<script>${js.replace(/<\/script/g, '<\\/script')}</script>
</body></html>`;
}
