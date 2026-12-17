#!/usr/bin/env node
/**
 * Put screenshots side by side with labels: one PNG for "before vs after" reviews.
 *
 *   node compare.mjs OUT.png A.png B.png [C.png ...] [options]
 *
 *   --labels "전,후"      one label per image, comma separated (default: file names)
 *   --title  "제목"        optional heading above the row
 *   --crop   x,y,w,h      crop every image to the same box (css px of the source image)
 *   --zoom   N            enlarge the (cropped) images N times with nearest-neighbour,
 *                         so pixel art stays sharp instead of blurring
 *   --cols   N            images per row (default: all in one row)
 *
 * Rendering is done in headless Chromium, so Korean labels use the system fonts
 * (Apple SD Gothic Neo on macOS, Noto Sans CJK on Linux if installed).
 */
import { readFileSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
function loadChromium() {
  for (const mod of ['playwright-core', 'playwright']) {
    try { return require(mod).chromium; } catch {}
    try { return require(require.resolve(mod, { paths: [process.cwd()] })).chromium; } catch {}
  }
  console.error('playwright-core not found. Run: npm i -D playwright-core  (in the scene folder)');
  process.exit(2);
}

const argv = process.argv.slice(2);
const opts = {};
const files = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) opts[argv[i].slice(2)] = argv[++i];
  else files.push(argv[i]);
}
const out = files.shift();
if (!out || files.length < 1) {
  console.error('usage: node compare.mjs OUT.png A.png B.png [--labels "전,후"] [--crop x,y,w,h] [--zoom 3]');
  process.exit(2);
}

const labels = opts.labels ? opts.labels.split(',') : files.map((f) => basename(f));
const crop = opts.crop ? opts.crop.split(',').map(Number) : null;
const zoom = Math.max(1, parseInt(opts.zoom || '1', 10));
const cols = parseInt(opts.cols || String(files.length), 10);

const images = files.map((f) => 'data:image/png;base64,' + readFileSync(resolve(f)).toString('base64'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const html = `<!doctype html><meta charset="utf-8"><style>
  body{margin:0;background:#1d1f24;color:#f3efe4;font:600 22px "Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR","Malgun Gothic",sans-serif}
  #wrap{display:inline-block;padding:20px}
  h1{font-size:26px;margin:0 0 14px}
  .grid{display:grid;grid-template-columns:repeat(${cols},auto);gap:18px}
  figure{margin:0}
  figcaption{margin:0 0 8px;padding:4px 10px;background:#3a3f4b;border-radius:6px;display:inline-block}
  .box{overflow:hidden;outline:2px solid #555}
  canvas{display:block;image-rendering:pixelated}
</style><div id="wrap">${opts.title ? `<h1>${esc(opts.title)}</h1>` : ''}<div class="grid">${images
  .map((_, i) => `<figure><figcaption>${esc(labels[i] ?? '')}</figcaption><div class="box"><canvas id="c${i}"></canvas></div></figure>`)
  .join('')}</div></div>`;

const browser = await loadChromium().launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(async ({ images, crop, zoom }) => {
  await document.fonts.ready;
  await Promise.all(images.map((src, i) => new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const [sx, sy, sw, sh] = crop || [0, 0, img.naturalWidth, img.naturalHeight];
      const c = document.getElementById('c' + i);
      c.width = sw * zoom; c.height = sh * zoom;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(img, sx, sy, sw, sh, 0, 0, sw * zoom, sh * zoom);
      ok();
    };
    img.onerror = fail;
    img.src = src;
  })));
}, { images, crop, zoom });
await page.locator('#wrap').screenshot({ path: out });
await browser.close();
console.log(`compare  ${out}  (${files.length} images${crop ? ', crop ' + crop.join(',') : ''}${zoom > 1 ? ', zoom ' + zoom + 'x' : ''})`);
