import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import subsetFont from 'subset-font';
import { PLAY_CSS } from './src/play/ui.js';
import { TACTICS_CSS } from './src/play/tactics.js';
// Usage: node build-play-tactics.mjs [episode]  (default ep1) -> <episode>-play-tactics.html
// Same player as build-play.mjs plus the tactics look (src/episodes/<ep>-tactics.js).
// Fonts: Nanum Myeongjo ExtraBold for dialogue (as in build-play.mjs), Galmuri 9/11 (SIL OFL) for windows.
const ep = process.argv[2] ?? 'ep1';
await mkdir('dist', { recursive: true });
await build({ entryPoints: [`src/episodes/${ep}-tactics.js`], bundle: true, format: 'iife', target: ['es2020'], outfile: `dist/${ep}-play-tactics.js`, minify: true, legalComments: 'none', loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.glb': 'binary' } });
const js = (await readFile(`dist/${ep}-play-tactics.js`, 'utf8')).replace(/<\/script/gi, '<\\/script');
const chars = [...new Set(js + PLAY_CSS + TACTICS_CSS + ' 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.,?!:;\'"()[]-…·~▶▼—/')].join('');
const sub = async (path) => (await subsetFont(await readFile(path), chars, { targetFormat: 'woff2' })).toString('base64');
const nanum = await sub('assets/fonts/NanumMyeongjo-ExtraBold.ttf');
const g11 = await sub('node_modules/galmuri/dist/Galmuri11.ttf');
const g9 = await sub('node_modules/galmuri/dist/Galmuri9.ttf');
const ff = (name, b64) => `@font-face{font-family:${name};src:url(data:font/woff2;base64,${b64}) format('woff2');font-display:block}`;
const page = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>에피소드 플레이 (택틱스)</title><style>
${ff('Batang', nanum)}${ff('G11', g11)}${ff('G9', g9)}
html,body{margin:0;height:100%;overflow:hidden;font-family:Batang,serif}
#stage{position:fixed;inset:0;width:100vw;height:100vh;display:block;image-rendering:pixelated}
${PLAY_CSS}
${TACTICS_CSS}</style></head><body><canvas id="stage" aria-label="에피소드 맵"></canvas><script>${js}</script></body></html>`;
await writeFile(`${ep}-play-tactics.html`, page);
console.log(`built ${ep}-play-tactics.html`, (page.length / 1024).toFixed(0), 'kB');
