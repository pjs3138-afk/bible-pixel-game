import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import subsetFont from 'subset-font';
import { PLAY_CSS } from './src/play/ui.js';
// Usage: node build-play.mjs [episode]  (default ep1) -> <episode>-play.html, one offline file.
const ep = process.argv[2] ?? 'ep1';
await mkdir('dist', { recursive: true });
await build({ entryPoints: [`src/episodes/${ep}.js`], bundle: true, format: 'iife', target: ['es2020'], outfile: `dist/${ep}-play.js`, minify: true, legalComments: 'none', loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.glb': 'binary' } });
const js = (await readFile(`dist/${ep}-play.js`, 'utf8')).replace(/<\/script/gi, '<\\/script');
// Nanum Myeongjo ExtraBold (SIL OFL 1.1, assets/fonts), cut down to the characters
// this episode uses and embedded, so the page works offline and stays small.
const chars = [...new Set(js + PLAY_CSS + ' 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.,?!:;\'"()[]-…·~▶▼')].join('');
const font = (await subsetFont(await readFile('assets/fonts/NanumMyeongjo-ExtraBold.ttf'), chars, { targetFormat: 'woff2' })).toString('base64');
const page = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>에피소드 플레이</title><style>
@font-face{font-family:Batang;src:url(data:font/woff2;base64,${font}) format('woff2');font-display:block}
html,body{margin:0;height:100%;overflow:hidden;font-family:Batang,serif;background:radial-gradient(ellipse at 30% 20%,#4a4a3c 0%,#2c2b26 55%,#1a1a17 100%)}
#stage{position:fixed;inset:0;width:100vw;height:100vh;display:block;image-rendering:auto}
${PLAY_CSS}</style></head><body><canvas id="stage" aria-label="에피소드 맵"></canvas><script>${js}</script></body></html>`;
await writeFile(`${ep}-play.html`, page);
console.log(`built ${ep}-play.html`, (page.length / 1024).toFixed(0), 'kB');
