import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { DIALOGUE_CSS } from './src/ui/dialogue.js';
await mkdir('dist', { recursive: true });
await build({ entryPoints: ['src/story-preview.js'], bundle: true, format: 'iife', target: ['es2020'], outfile: 'dist/story.js', minify: true, legalComments: 'none', loader: { '.png': 'dataurl', '.glb': 'binary' } });
const js = (await readFile('dist/story.js', 'utf8')).replace(/<\/script/gi, '<\\/script');
// Galmuri11 Bold (SIL OFL 1.1), embedded so the page works offline.
const font = (await readFile('node_modules/galmuri/dist/Galmuri11-Bold.woff2')).toString('base64');
const page = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>에덴동산 — 스토리 데모</title><style>
@font-face{font-family:Galmuri;src:url(data:font/woff2;base64,${font}) format('woff2');font-display:block}
html,body{margin:0;height:100%;background:#fff;overflow:hidden;font-family:Galmuri,sans-serif;-webkit-font-smoothing:none}
#stage{position:fixed;left:0;top:0;width:100vw;height:100vh;display:block;image-rendering:pixelated;outline:none}
.dlg .portrait{position:relative}.dlg .portrait canvas.light{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
${DIALOGUE_CSS}</style></head>
<body><canvas id="stage" tabindex="0" aria-label="에덴동산 스토리 데모"></canvas><script>${js}</script></body></html>`;
await writeFile('eden-story-demo.html', page);
console.log('built eden-story-demo.html', ((page.length) / 1024).toFixed(0), 'kB');
