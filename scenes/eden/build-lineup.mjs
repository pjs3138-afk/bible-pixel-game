import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await build({ entryPoints: ['src/lineup.js'], bundle: true, format: 'iife', target: ['es2020'], outfile: 'dist/lineup.js', minify: true, legalComments: 'none' });
const js = (await readFile('dist/lineup.js', 'utf8')).replace(/<\/script/gi, '<\\/script');
const font = (await readFile('node_modules/galmuri/dist/Galmuri11-Bold.woff2')).toString('base64');
const page = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>에덴동산 — 등장인물</title><style>
@font-face{font-family:Galmuri;src:url(data:font/woff2;base64,${font}) format('woff2');font-display:block}
html,body{margin:0;height:100%;background:#fff;overflow:hidden;font-family:Galmuri,sans-serif;-webkit-font-smoothing:none}
#stage{position:fixed;left:0;top:0;width:100vw;height:72vh;display:block;image-rendering:pixelated;outline:none}
.plate{position:fixed;transform:translate(-50%,-100%);background:rgba(28,26,23,.9);color:#f2cf55;border:2px solid #a8781e;padding:3px 8px;font-size:15px;white-space:nowrap;pointer-events:none}
.portraits{position:fixed;left:0;right:0;bottom:0;height:28vh;display:flex;justify-content:center;align-items:center;gap:22px;background:#2e2a25;border-top:3px solid #d6a62e}
.portraits figure{margin:0;text-align:center;color:#f7f3e8;font-size:14px}
.portraits img{width:112px;height:112px;image-rendering:pixelated;border:3px solid #a8781e;box-shadow:0 0 0 2px #1c1a17;display:block;margin-bottom:6px;background:#3f3a33}
</style></head>
<body><canvas id="stage" tabindex="0" aria-label="에덴동산 등장인물"></canvas><div class="portraits"></div><script>${js}</script></body></html>`;
await writeFile('eden-cast.html', page);
console.log('built eden-cast.html');
