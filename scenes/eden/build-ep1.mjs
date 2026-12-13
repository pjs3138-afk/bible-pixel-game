import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await build({ entryPoints: ['src/ep1-map.js'], bundle: true, format: 'iife', target: ['es2020'], outfile: 'dist/ep1.js', minify: true, legalComments: 'none', loader: { '.png': 'dataurl', '.glb': 'binary' } });
const js = (await readFile('dist/ep1.js', 'utf8')).replace(/<\/script/gi, '<\\/script');
const page = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>에피소드 1 — 맵 테스트</title><style>
html,body{margin:0;height:100%;overflow:hidden;background:radial-gradient(ellipse at 30% 20%,#f3e2c8 0%,#d9c2c4 45%,#b9a7b4 100%)}
#stage{position:fixed;inset:0;width:100vw;height:100vh;display:block;image-rendering:auto}
</style></head><body><canvas id="stage"></canvas><script>${js}</script></body></html>`;
await writeFile('ep1-map.html', page);
console.log('built ep1-map.html', (page.length / 1024).toFixed(0), 'kB');
