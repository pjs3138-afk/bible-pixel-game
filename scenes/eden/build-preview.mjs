import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await build({ entryPoints: ['src/preview.js'], bundle: true, format: 'iife', target: ['es2020'], outfile: 'dist/preview.js', minify: true, legalComments: 'none' });
const js = (await readFile('dist/preview.js', 'utf8')).replace(/<\/script/gi, '<\\/script');
const page = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>에덴동산 — 스타일 미리보기</title><style>html,body{margin:0;height:100%;background:#fff;overflow:hidden}
#stage{position:fixed;left:3vw;top:3vh;width:94vw;height:94vh;display:block;image-rendering:pixelated}</style></head>
<body><canvas id="stage" tabindex="0" aria-label="에덴동산 스타일 미리보기"></canvas><script>${js}</script></body></html>`;
await writeFile('style-preview.html', page);
console.log('built style-preview.html', (js.length / 1024).toFixed(0), 'kB');
