#!/usr/bin/env node
/**
 * Capture screenshots of an episode page (single-file HTML or a URL).
 *
 *   node shot.mjs <page> [options]
 *
 *   <page>            path to an .html file, or an http(s) URL
 *   --out DIR         output folder (default ./shots)
 *   --name NAME       file name prefix (default: page file name)
 *   --vp LIST         viewports "WxH:tag,..." (default 1280x800:wide)
 *   --wait SEC        extra wait after the page is ready (default 1.5)
 *   --steps LIST      actions run in order, then a final shot; separated by ";"
 *                       wait:1.2          wait seconds
 *                       key:Space         press a key
 *                       click:640,400     click at css pixel x,y
 *                       tile:4,3          click the centre of map tile 4,3 (window.__play.project)
 *                       walk:4,3          window.__play.walkTo([4,3]) - path-finds and walks there
 *                       eval:JS           run JS in the page
 *                       shot:label        take a screenshot now, named <name>-<tag>-<label>.png
 *   --query STR       extra query string appended to the URL (e.g. "fx=0")
 *
 * Ready signal: waits for window.__playReady, window.__dioramaReady or window.__ready
 * (whichever the page sets, up to 30 s), then falls back to the load event.
 *
 * Prints one line per shot and a final JSON summary. Exit code is 1 when the page
 * threw an error or logged console.error, so a clean run is evidence, not a guess.
 */
import { mkdirSync } from 'node:fs';
import { resolve, basename, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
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

function parseArgs(argv) {
  const opts = { out: 'shots', vp: '1280x800:wide', wait: 1.5, steps: '', query: '' };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) opts[a.slice(2)] = argv[++i];
    else rest.push(a);
  }
  opts.page = rest[0];
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
if (!opts.page) {
  console.error('usage: node shot.mjs <page.html|url> [--out DIR] [--vp 1280x800:wide] [--steps "wait:1;shot:a"]');
  process.exit(2);
}

let url = /^https?:\/\//.test(opts.page) ? opts.page : pathToFileURL(resolve(opts.page)).href;
if (opts.query) url += (url.includes('?') ? '&' : '?') + opts.query;
const name = opts.name || basename(opts.page, extname(opts.page)).replace(/[^\w.-]+/g, '_') || 'page';
const viewports = opts.vp.split(',').map((s) => {
  const [size, tag] = s.split(':');
  const [w, h] = size.split('x').map(Number);
  return { w, h, tag: tag || size };
});
const steps = (opts.steps || '').split(';').map((s) => s.trim()).filter(Boolean);
mkdirSync(opts.out, { recursive: true });

const chromium = loadChromium();
const launch = { headless: true, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox'] };
if (process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(launch);

const written = [];
const errors = [];
for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.w, height: vp.h } });
  page.on('pageerror', (e) => errors.push(`[${vp.tag}] pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${vp.tag}] console: ${m.text()}`); });

  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  const ready = await page
    .waitForFunction(() => window.__playReady === true || window.__dioramaReady === true || window.__ready === true,
      null, { timeout: 30000 })
    .then(() => true, () => false);
  await page.waitForTimeout(opts.wait * 1000);

  const snap = async (label) => {
    const file = join(opts.out, `${name}-${vp.tag}${label ? '-' + label : ''}.png`);
    await page.screenshot({ path: file });
    written.push(file);
    console.log(`shot  ${file}  (${vp.w}x${vp.h}, ready=${ready})`);
  };

  let lastWasShot = false;
  for (const step of steps) {
    const i = step.indexOf(':');
    const kind = i < 0 ? step : step.slice(0, i);
    const arg = i < 0 ? '' : step.slice(i + 1);
    lastWasShot = false;
    try {
    if (kind === 'wait') await page.waitForTimeout(parseFloat(arg) * 1000);
    else if (kind === 'key') await page.keyboard.press(arg);
    else if (kind === 'click') { const [x, y] = arg.split(',').map(Number); await page.mouse.click(x, y); }
    else if (kind === 'walk') {
      const [x, y] = arg.split(',').map(Number);
      await page.evaluate(([x, y]) => window.__play?.walkTo?.([x, y]), [x, y]);
    } else if (kind === 'tile') {
      const [x, y] = arg.split(',').map(Number);
      const pt = await page.evaluate(([x, y]) => window.__play?.project?.(x, y), [x, y]);
      if (pt) await page.mouse.click(pt[0], pt[1]);
      else errors.push(`[${vp.tag}] tile:${arg} - page has no window.__play.project`);
    } else if (kind === 'eval') await page.evaluate(arg);
    else if (kind === 'shot') { await snap(arg); lastWasShot = true; }
    else errors.push(`unknown step "${step}"`);
    } catch (e) {
      errors.push(`[${vp.tag}] step "${step}" failed: ${e.message.split('\n')[0]}`);
    }
  }
  if (!lastWasShot) await snap(steps.length ? 'end' : '');
  await page.close();
}
await browser.close();

for (const e of errors) console.log('ERROR ' + e);
console.log(JSON.stringify({ page: url, written, errors: errors.length }, null, 0));
process.exit(errors.length ? 1 : 0);
