/**
 * Tactics look for the episode player (JS picked mock-up "C", 2026-12-15).
 * Same episode data and engine; this module only restyles and adds:
 *  - painted map regraded (light from the upper left, chunky pixels), shown pixelated, camera 1.4x closer
 *  - faint tile grid, blue move range (MOVE tiles), gold tile cursor, bobbing marker over the heroine
 *  - navy windows (portraits: the original illustrations) with a light rim: unit status, command menu, turn order, tile info,
 *    and a bottom dialogue window with a framed portrait and a name tab
 * Genre conventions only; no frame art, fonts or pictures from any particular game.
 */
import { ambientFx } from './ambient.js';

export const MOVE = 4;
// world units per sprite-sheet pixel (Adam: 1.3 units tall over a 110 px frame, the 2x sheets of 2026-12-15)
const TEXEL = 1.3 / 110;
const texel = (d, framePx) => ({ ...d, height: framePx * TEXEL });
// The canvas renders at RS buffer pixels per CSS pixel: the screen's own ratio on retina, and 2x
// (then smoothly halved by the browser) on ordinary screens, so a sheet pixel always covers a whole
// number of buffer pixels without the camera jumping between 1x and 2x sprite sizes.
const RS = Math.max(2, globalThis.devicePixelRatio || 1);

const TERRAIN = { g: '풀밭', G: '풀밭', d: '흙길', w: '물', p: '길' };

/** Returns an episode override: globalThis.__episodeOverride = tacticsLook({...}). */
/**
 * Episode flow (JS sketch, 2026-12-15):
 *  1. opening: a title window over the darkened map with the chapter, the verse and a short situation note
 *  2. closing it plays a short "stage start" banner, then the heroine can be moved
 *  3. after the event: a result window with a short explanation and a lesson (replaces the end card)
 */
export function tacticsLook({ map, sheets = {}, faces = {}, zoom = 1.4, opening = null, lesson = null, fx = null }) {
  return (ep) => {
    // sheets: { id: { sheet, w, h } } (frame size in sheet px); without one the episode's own sheet is kept
    const sheetOf = (id, d) => {
      const n = sheets[id];
      return n ? texel({ ...d, sheet: n.sheet, aspect: n.w / n.h }, n.h) : texel(d, (id === 'serpent' ? 50 : 55) * 2);
    };
    const speakers = Object.fromEntries(Object.entries(ep.speakers).map(([k, v]) => [k, faces[k] ? { ...v, img: faces[k] } : v]));
    let dist = new Map();
    const k = (r, c) => `${r},${c}`;
    return {
      ...ep,
      backdrop: { ...ep.backdrop, src: map, rendering: 'pixelated', spriteScale: RS },
      // Sprites stay crisp only when one sheet pixel covers a whole number of screen pixels:
      // give every sprite the same world size per sheet pixel (Adam's), then snap the zoom
      // so that size lands on a whole number of device pixels for the current window.
      // (Very small windows, under 3/4 buffer pixel per sheet pixel, keep the asked zoom and filter smoothly.)
      view: { zoom: (pxPerUnit) => { const d = pxPerUnit * RS * TEXEL, t = zoom * d; return t < 0.75 ? zoom : Math.max(1, Math.round(t)) / d; } },
      player: sheetOf('player', ep.player),
      npcs: ep.npcs.map((n) => sheetOf(n.id, n)),
      speakers,
      // the opening window carries the verse, so the narration line is not repeated
      intro: opening ? ep.intro.filter((l) => 'hint' in l) : ep.intro,
      canWalk: (from, to) => dist.has(k(...to)) && dist.get(k(...to)) <= MOVE,
      extend: (api) => {
        const x = extend(api, { faces, speakers });
        flow(api, { opening, lesson, chapter: ep.chapter });
        const amb = fx ? ambientFx(api, fx) : null; // water glints, sun rays (fx: { water, rays })
        return {
          frame: (t) => { dist = x.frame(t) ?? dist; amb?.frame(t); },
          introDone: () => api.ui.hideDialogue(), // map phase: windows instead of the narration band
        };
      },
    };
  };
}

function extend(api, { faces }) {
  const { THREE, scene, camera, canvas, tiles, levels: L, types: T, rows, cols, me, player, walkable, pickTile, hover } = api;
  document.body.classList.add('tactics');
  document.querySelector('.talk')?.classList.remove('follow');

  // Sprites lean back to face the camera's 30-degree pitch, so a sheet pixel is as tall as it is
  // wide on screen (upright quads squash rows to 0.87 and drop eye pixels).
  const pitch = Math.asin(camera.position.y / camera.position.length());
  for (const a of [player, ...Object.values(api.npcs)]) {
    a.quad.rotation.order = 'YXZ'; a.quad.rotation.x = -pitch;
    const tex = a.quad.material.map; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; // shrinking: average, never drop eye pixels
  }
  canvas.style.imageRendering = 'auto'; // the 2x buffer is halved smoothly on ordinary screens

  // ---- map overlays ----------------------------------------------------------
  const center = (r, c) => tiles.center(r, c);
  const gridPts = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!walkable(r, c) && T[r][c] !== 'w') continue;
    const p = center(r, c), y = p.y + 0.015, h = 0.5;
    gridPts.push(p.x - h, y, p.z - h, p.x + h, y, p.z - h, p.x + h, y, p.z - h, p.x + h, y, p.z + h,
      p.x + h, y, p.z + h, p.x - h, y, p.z + h, p.x - h, y, p.z + h, p.x - h, y, p.z - h);
  }
  const grid = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3)),
    new THREE.LineBasicMaterial({ color: 0x141810, transparent: true, opacity: 0.28, depthWrite: false }));
  scene.add(grid);

  const rangeMat = new THREE.MeshBasicMaterial({ color: 0x3a7bff, transparent: true, opacity: 0.42, depthWrite: false });
  const rangeGeo = new THREE.PlaneGeometry(0.9, 0.9);
  const rangeGroup = new THREE.Group();
  scene.add(rangeGroup);
  for (let i = 0; i < rows * cols; i++) {
    const m = new THREE.Mesh(rangeGeo, rangeMat);
    m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = -1;
    rangeGroup.add(m);
  }
  // hover cursor: gold instead of blue
  const [fill, rimA, rimB] = hover.children;
  fill.material.color.set(0xfff0b0);
  rimA.material.color.set(0xfff4c8);
  rimB.material.color.set(0x3a2a08);

  // marker over the unit whose turn it is
  const triShape = new THREE.Shape([[-0.14, 0.12], [0.14, 0.12], [0, -0.1]].map(([a, b]) => new THREE.Vector2(a, b)));
  const pointer = new THREE.Mesh(new THREE.ShapeGeometry(triShape), new THREE.MeshBasicMaterial({ color: 0xf2d470, depthTest: false, side: THREE.DoubleSide }));
  pointer.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(triShape.getPoints()), new THREE.LineBasicMaterial({ color: 0x1c1408, depthTest: false })));
  pointer.renderOrder = 12;
  scene.add(pointer);

  /** Walking distance from the heroine (4 directions, one level up or down per step). */
  function distances(from) {
    const d = new Map([[`${from[0]},${from[1]}`, 0]]);
    const q = [from];
    while (q.length) {
      const [r, c] = q.shift();
      const n = d.get(`${r},${c}`);
      if (n >= MOVE) continue;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc, key = `${nr},${nc}`;
        if (!walkable(nr, nc) || d.has(key) || Math.abs(L[nr][nc] - L[r][c]) > 1) continue;
        d.set(key, n + 1); q.push([nr, nc]);
      }
    }
    return d;
  }

  // ---- panels ------------------------------------------------------------------
  const sp = api.speakers;
  const face = (id) => faces[id] ?? sp[id]?.img ?? '';
  document.body.insertAdjacentHTML('beforeend', `
    <div class="tx-map">
      <div class="tx-win tx-status">
        <div class="tx-face"><img src="${face('player')}" alt=""></div>
        <div class="tx-stat">
          <div class="tx-name">${sp.player?.name ?? ''}</div>
          <div class="tx-row"><span class="tx-lbl">HP</span><span>30/30</span></div><div class="tx-bar hp"><i></i></div>
          <div class="tx-row"><span class="tx-lbl">MP</span><span>12/12</span></div><div class="tx-bar mp"><i></i></div>
        </div>
        <div class="tx-lbl tx-foot">이동 <b>${MOVE}</b> · 오르기 <b>1</b>단</div>
      </div>
      <div class="tx-win tx-menu"><ul>
        <li class="on" data-cmd="move">이동</li><li data-cmd="talk">대화</li><li class="off">기다림</li>
      </ul></div>
      <div class="tx-win tx-turn"><div class="tx-lbl">순서</div>
        ${['player', 'adam', 'serpent'].filter((id) => sp[id]).map((id, i) => `<div class="tx-tface${i ? '' : ' now'}"><img src="${face(id)}" alt=""><span>${[0, 3, 5][i]}</span></div>`).join('')}
      </div>
      <div class="tx-win tx-tile">
        <div class="tx-row"><span class="tx-tname"></span><span class="tx-lbl tx-tpos"></span></div>
        <div class="tx-row"><span class="tx-lbl">높이</span><span class="tx-th"></span><span class="tx-lbl">거리</span><span class="tx-td"></span></div>
      </div>
    </div>`);
  const q = (s) => document.querySelector(s);
  const tileUI = { name: q('.tx-tname'), pos: q('.tx-tpos'), h: q('.tx-th'), d: q('.tx-td') };
  let hoverTile = null, dist = new Map(), lastKey = '';
  function showTile(t) {
    if (!t) t = me.tile;
    const [r, c] = t, n = dist.get(`${r},${c}`);
    tileUI.name.textContent = TERRAIN[T[r][c]] ?? '땅';
    tileUI.pos.textContent = `(${r},${c})`;
    tileUI.h.textContent = L[r][c];
    tileUI.d.textContent = n === undefined ? '—' : n;
  }
  canvas.addEventListener('pointermove', (ev) => { hoverTile = pickTile(ev); showTile(hoverTile); });
  canvas.addEventListener('pointerleave', () => { hoverTile = null; showTile(null); });
  q('.tx-menu').addEventListener('click', (ev) => {
    const li = ev.target.closest('li');
    if (!li || li.classList.contains('off') || api.isBusy()) return;
    if (li.dataset.cmd === 'talk') {
      const spot = api.spots.find((s) => !s.done);
      if (spot) api.trigger(spot);
    }
  });

  const tmp = new THREE.Vector3();
  return {
    frame(t) {
      const busy = api.isBusy();
      const talking = document.body.classList.contains('tx-ended') || api.inScript() || !!document.querySelector('.talk:not([hidden]) .bal-slot:not([hidden]), .talk:not([hidden]) .narr:not([hidden])');
      document.body.classList.toggle('talking', talking);
      const key = `${me.tile[0]},${me.tile[1]}`;
      if (key !== lastKey && !me.moving) { dist = distances(me.tile); lastKey = key; showTile(hoverTile); }
      let i = 0;
      if (!busy && !talking) {
        for (const [kk, n] of dist) {
          if (n === 0) continue;
          const [r, c] = kk.split(',').map(Number), p = center(r, c), m = rangeGroup.children[i++];
          m.position.set(p.x, p.y + 0.012, p.z); m.visible = true;
        }
      }
      for (; i < rangeGroup.children.length; i++) rangeGroup.children[i].visible = false;
      grid.visible = !talking;
      pointer.visible = !busy && !talking;
      tmp.copy(player.group.position);
      pointer.position.set(tmp.x, tmp.y + 1.5 + Math.abs(Math.sin(t * 4)) * 0.08, tmp.z);
      pointer.quaternion.copy(camera.quaternion);
      return me.moving ? null : dist;
    },
  };
}

const esc = (t) => String(t ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

function flow(api, { opening, lesson, chapter }) {
  const body = document.body;
  // 3. result window instead of the end card; count wrong answers on the way
  let tries = 0, wrong = 0;
  const choose = api.ui.choose.bind(api.ui);
  api.ui.choose = async (o) => {
    const i = await choose(o);
    tries++; if (!o.options[i]?.correct) wrong++;
    return i;
  };
  if (lesson) {
    api.ui.endCard = () => {
      api.ui.hideDialogue();
      const result = wrong === 0 ? lesson.resultFirst : lesson.resultRetry.replace('{n}', wrong + 1);
      body.insertAdjacentHTML('beforeend', `
        <div class="tx-veil tx-lesson-veil"><div class="tx-win tx-pop tx-lesson">
          <div class="tx-kicker">${esc(lesson.kicker)}</div>
          <div class="tx-title">${esc(lesson.title)}</div>
          <div class="tx-sec"><span class="tx-tag">결과</span><p>${esc(result)}</p></div>
          <div class="tx-sec"><span class="tx-tag">해설</span><p>${esc(lesson.explain)}</p></div>
          <div class="tx-sec"><span class="tx-tag gold">교훈</span><p class="tx-moral">${esc(lesson.moral)}</p></div>
          ${lesson.verse ? `<blockquote>${esc(lesson.verse)}<cite>${esc(lesson.verseRef)}</cite></blockquote>` : ''}
          <div class="tx-btns"><button class="tx-btn" data-act="again">처음부터 다시</button>${lesson.next ? `<span class="tx-lbl">다음: ${esc(lesson.next)}</span>` : ''}</div>
        </div></div>`);
      body.classList.add('tx-ended');
      document.querySelector('.tx-lesson [data-act=again]').addEventListener('click', () => location.reload());
      return new Promise(() => {});
    };
  }
  // 1 + 2. opening window, then the stage-start banner
  if (!opening) return;
  body.classList.add('tx-opening');
  body.insertAdjacentHTML('beforeend', `
    <div class="tx-veil tx-open-veil"><div class="tx-win tx-pop tx-open">
      <div class="tx-kicker">${esc(chapter.book)} · ${esc(chapter.place)}</div>
      <div class="tx-title">${esc(opening.title)}</div>
      <blockquote>${esc(opening.verse)}<cite>${esc(opening.verseRef)}</cite></blockquote>
      <p class="tx-situ">${esc(opening.situation)}</p>
      <div class="tx-btns"><button class="tx-btn" data-act="start">시작하기</button><span class="tx-lbl">클릭 · Enter</span></div>
    </div></div>
    <div class="tx-stage" hidden><div class="tx-band"><span class="tx-s1">${esc(opening.stage ?? 'STAGE START')}</span><span class="tx-s2">${esc(opening.goal ?? '')}</span></div></div>`);
  const veil = document.querySelector('.tx-open-veil'), stage = document.querySelector('.tx-stage');
  let started = false;
  const start = () => {
    if (started) return; started = true;
    window.removeEventListener('keydown', onKey, true);
    veil.classList.add('tx-out');
    setTimeout(() => { veil.remove(); stage.hidden = false; body.classList.add('tx-starting'); }, 260);
    setTimeout(() => { stage.classList.add('tx-out'); body.classList.remove('tx-opening'); }, 260 + 1500);
    setTimeout(() => { stage.remove(); body.classList.remove('tx-starting'); }, 260 + 1500 + 300);
  };
  const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); start(); } };
  window.addEventListener('keydown', onKey, true);
  veil.addEventListener('click', start);
}

export const TACTICS_CSS = `
  html, body { background: radial-gradient(ellipse at 50% 38%, #2e3446 0%, #1a1e2c 55%, #0c0d14 100%) !important; }
  body.tactics { --rim: #d8c690; --ink: #08080e; --navy: linear-gradient(180deg, rgba(30,38,78,.93), rgba(12,15,38,.95)); }
  .tx-win, body.tactics .badge, body.tactics .hint, body.tactics .bal, body.tactics .narr, body.tactics .endcard {
    position: absolute; box-sizing: border-box; color: #efe8d2; background: var(--navy);
    border: 3px solid var(--rim); border-radius: 0;
    box-shadow: 0 0 0 3px var(--ink), inset 0 0 0 3px #2b3466, inset 0 3px 0 3px #4a5590, 6px 6px 0 3px rgba(0,0,0,.4); }
  .tx-win::before, .tx-win::after, body.tactics .bal::before, body.tactics .bal::after, body.tactics .badge::before, body.tactics .badge::after {
    content: ''; position: absolute; width: 9px; height: 9px; background: #f4e6b0; box-shadow: 0 0 0 3px var(--ink); transform: rotate(45deg); top: -7px; }
  .tx-win::before, body.tactics .bal::before, body.tactics .badge::before { left: -7px; }
  .tx-win::after, body.tactics .bal::after, body.tactics .badge::after { right: -7px; }
  .tx-map { position: fixed; inset: 0; pointer-events: none; z-index: 2; font-family: G11, Batang, sans-serif; font-size: 22px; }
  body.talking .tx-map { display: none; }
  .tx-lbl { font-family: G9, G11, sans-serif; font-size: 18px; color: #b9b08f; letter-spacing: 1px; }
  .tx-lbl b { color: #f2d470; font-weight: normal; }
  .tx-row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .tx-status { left: 24px; top: 24px; width: 396px; padding: 15px 18px; display: flex; flex-wrap: wrap; gap: 0 18px; }
  .tx-face { width: 102px; height: 102px; border: 3px solid var(--rim); box-shadow: 0 0 0 3px var(--ink); overflow: hidden; background: #2a2420; }
  .tx-face { box-sizing: border-box; } .tx-face img, .tx-tface img { width: 100%; height: 100%; object-fit: cover; margin: 0; image-rendering: auto; display: block; }
  .tx-stat { flex: 1; } .tx-stat .tx-row span:last-child { font-size: 18px; }
  .tx-name { font-size: 28px; margin-bottom: 2px; }
  .tx-bar { position: relative; height: 12px; background: #0a0b14; box-shadow: 0 0 0 3px var(--ink), inset 0 0 0 2px #2a2f44; margin: 4px 0 10px; }
  .tx-bar i { position: absolute; left: 2px; right: 2px; top: 2px; bottom: 2px; }
  .tx-bar.hp i { background: linear-gradient(#9fe07a 0 40%, #4f9a3a 40%); }
  .tx-bar.mp i { background: linear-gradient(#8fc4ff 0 40%, #3a6ac0 40%); }
  .tx-foot { width: 100%; margin-top: 8px; }
  .tx-menu { left: 24px; top: 252px; width: 210px; padding: 9px 12px 9px 6px; pointer-events: auto; }
  .tx-menu ul { margin: 0; padding: 0; }
  .tx-menu li { list-style: none; padding: 4px 0 4px 34px; position: relative; cursor: pointer; }
  .tx-menu li:hover::before, .tx-menu li.on::before { content: ''; position: absolute; left: 4px; top: 9px; width: 21px; height: 15px; background: #f2d470;
    clip-path: polygon(0 30%, 55% 30%, 55% 0, 100% 50%, 55% 100%, 55% 70%, 0 70%); }
  .tx-menu:hover li.on:not(:hover)::before { display: none; }
  .tx-menu li.off { color: #6f6c78; cursor: default; } .tx-menu li.off::before { display: none; }
  .tx-turn { right: 24px; top: 24px; width: 90px; padding: 10px 15px 6px; text-align: center; }
  .tx-tface { position: relative; width: 54px; height: 54px; margin: 8px 0 9px; border: 3px solid var(--rim); box-shadow: 0 0 0 3px var(--ink); overflow: hidden; background: #2a2420; box-sizing: border-box; }
  
  .tx-tface.now { box-shadow: 0 0 0 3px var(--ink), 0 0 0 6px #f2d470; }
  .tx-tface span { position: absolute; right: 0; bottom: 0; font-family: G9, sans-serif; font-size: 15px; background: var(--ink); color: #f2d470; padding: 0 3px; }
  .tx-tile { right: 24px; bottom: 24px; width: 300px; padding: 12px 18px; }
  .tx-tname { color: #f2d470; font-size: 22px; }

  /* chapter badge and goal: top centre */
  body.tactics .hud { left: 0; right: 0; top: 24px; align-items: center; z-index: 3; }
  /* goal line sits bottom centre on the map screen, clear of the side windows; hidden while someone talks */
  body.tactics .hud .hint { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); white-space: nowrap; max-width: calc(100vw - 720px); overflow: hidden; text-overflow: ellipsis; }
  body.talking .hud .hint { display: none; }
  /* smaller screens: shrink every window evenly */
  @media (max-width: 1300px), (max-height: 860px) { body.tactics .tx-map, body.tactics .hud, body.tactics .talk, body.tactics .tx-veil { zoom: .82; } }
  @media (max-width: 1000px), (max-height: 700px) { body.tactics .tx-map, body.tactics .hud, body.tactics .talk, body.tactics .tx-veil { zoom: .66; } }
  body.tactics .badge { position: relative; padding: 6px 24px; font-family: G11, Batang, sans-serif; font-size: 22px; }
  body.tactics .badge .book { color: #f2d470; }
  body.tactics .hint { position: relative; font-family: G9, G11, sans-serif; font-size: 18px; padding: 6px 16px; color: #e6dfc8; box-shadow: 0 0 0 3px var(--ink); }
  body.tactics .hint::before { color: #f2d470; }

  /* dialogue: one navy window across the bottom, portrait framed on the left */
  body.tactics .bal-slot { left: 36px !important; right: 36px !important; top: auto !important; bottom: 24px !important; width: auto; height: 228px; }
  body.tactics .bal-slot.dim { display: none; }
  body.tactics .bal { inset: 0; width: auto; padding: 0; clip-path: none !important; filter: none !important; }
  body.tactics .bal .in { clip-path: none !important; background: none; height: 100%; min-height: 0; padding: 26px 40px 18px 252px; color: #efe8d2; }
  body.tactics .bal .line { font-size: 26px; line-height: 1.75; min-height: 0; }
  body.tactics .bal .prompt { font-family: G9, G11, sans-serif; font-size: 18px; color: #b9b08f; margin-bottom: 6px; }
  body.tactics .bal .opts li { font-size: 21px; padding: 3px 10px 3px 40px; }
  body.tactics .bal .opts li .r { color: #b9b08f; font-family: G9, sans-serif; font-size: 16px; }
  body.tactics .bal .opts li.hot { background: rgba(242,212,112,.16); box-shadow: inset 0 0 0 2px rgba(242,212,112,.35); }
  body.tactics .bal .opts li.hot::before { background: #f2d470; width: 21px; height: 15px; top: 11px; left: 8px;
    clip-path: polygon(0 30%, 55% 30%, 55% 0, 100% 50%, 55% 100%, 55% 70%, 0 70%); }
  body.tactics .bal .opts li.wrong { background: rgba(196,80,60,.35); }
  body.tactics .bal .foot { position: absolute; left: 252px; right: 40px; bottom: 14px; }
  body.tactics .bal .ref { font-family: G9, sans-serif; font-size: 16px; color: #b9b08f; }
  body.tactics .tail { display: none; }
  body.tactics .face { left: 24px !important; right: auto !important; top: 21px !important; bottom: auto !important; width: 192px; height: 192px;
    border: 3px solid var(--rim); box-shadow: 0 0 0 3px var(--ink); background: #2a2420; overflow: hidden; box-sizing: border-box; }
  body.tactics .face .pimg { clip-path: none; filter: none; image-rendering: auto; }
  body.tactics .face canvas { clip-path: none; filter: none; }
  body.tactics .bal-slot .name { left: 252px !important; right: auto !important; top: -30px !important; bottom: auto !important; width: auto;
    padding: 3px 18px; font-family: G11, sans-serif; font-size: 22px; color: #f2d470; text-shadow: none; letter-spacing: 0;
    background: var(--navy); border: 3px solid var(--rim); box-shadow: 0 0 0 3px var(--ink); }
  body.tactics .talk.next-b .cont { right: 22px; bottom: 16px; background: var(--ink); }
  body.tactics .talk.next-b .cont i { background: #f2d470; }
  body.tactics .bal.pop { animation: txpop .18s steps(3) both; }
  @keyframes txpop { from { transform: scaleY(.1); opacity: 0; } to { transform: none; opacity: 1; } }
  body.tactics .narr { left: 36px; right: 36px; bottom: 24px; width: auto; transform: none; padding: 26px 40px 14px; text-align: left; border-top: 3px solid var(--rim); border-bottom: 3px solid var(--rim); }
  body.tactics .narr.opening { animation: txpop .18s steps(3) both; }
  body.tactics .narr .line { font-size: 24px; }
  body.tactics .narr .foot { font-family: G9, sans-serif; font-size: 16px; color: #b9b08f; }
  body.tactics .endcard { position: fixed; padding: 24px 40px; }

  /* ---- episode flow: opening window, stage banner, result window ---- */
  .tx-veil { position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center; background: rgba(6,8,16,.5); cursor: pointer; }
  .tx-lesson-veil { cursor: default; background: rgba(6,8,16,.6); }
  .tx-veil.tx-out { animation: fadeout .26s steps(3) both; }
  .tx-win.tx-pop { position: relative; animation: txpop .22s steps(4) both; padding: 26px 40px 22px; font-family: G11, sans-serif; }
  .tx-open { width: min(780px, 90vw); }
  .tx-lesson { width: min(860px, 92vw); max-height: 92vh; overflow: auto; }
  .tx-kicker { font-family: G9, sans-serif; font-size: 18px; color: #b9b08f; letter-spacing: 2px; }
  .tx-title { font-family: Batang, serif; font-size: 34px; color: #f2d470; margin: 6px 0 16px; }
  .tx-pop blockquote { margin: 0 0 16px; padding: 14px 20px; background: rgba(0,0,0,.25); border-left: 6px solid #d8c690;
    font-family: Batang, serif; font-size: 22px; line-height: 1.75; color: #f3ecd6; word-break: keep-all; }
  .tx-pop cite { display: block; margin-top: 6px; font-style: normal; font-family: G9, sans-serif; font-size: 16px; color: #b9b08f; text-align: right; }
  .tx-situ, .tx-sec p { margin: 0; font-family: Batang, serif; font-size: 19px; line-height: 1.75; color: #e6dfc8; word-break: keep-all; }
  .tx-sec { display: flex; gap: 16px; align-items: baseline; margin-bottom: 12px; }
  .tx-tag { flex: none; font-family: G9, sans-serif; font-size: 16px; padding: 2px 10px; border: 2px solid #8f8a74; color: #d9d2b8; }
  .tx-tag.gold { border-color: #f2d470; color: #f2d470; }
  .tx-moral { color: #fff3c4 !important; }
  .tx-btns { display: flex; align-items: center; gap: 18px; margin-top: 18px; }
  .tx-btn { font-family: G11, sans-serif; font-size: 22px; color: #1a1408; background: #f2d470; border: 3px solid #08080e; box-shadow: 0 0 0 3px #d8c690, 4px 4px 0 3px rgba(0,0,0,.4);
    padding: 6px 22px; cursor: pointer; }
  .tx-btn:hover { background: #ffe58c; }
  body.tx-opening .tx-map, body.tx-opening .hud, body.tx-ended .tx-map, body.tx-ended .hud { visibility: hidden; }
  body.tx-opening .backdrop, body.tx-opening #stage, body.tx-opening .fx-layer { filter: brightness(.55) saturate(.8); }
  body .backdrop, body #stage { transition: filter .5s steps(5); }
  .tx-stage { position: fixed; inset: 0; z-index: 19; display: flex; align-items: center; justify-content: center; pointer-events: all; }
  .tx-stage[hidden] { display: none; }
  .tx-stage.tx-out { animation: fadeout .3s steps(3) both; }
  .tx-band { width: 100%; padding: 18px 0 16px; text-align: center; background: linear-gradient(90deg, transparent, rgba(12,15,38,.92) 18%, rgba(12,15,38,.92) 82%, transparent);
    border-top: 3px solid #d8c690; border-bottom: 3px solid #d8c690; animation: txband .5s steps(5) both; }
  .tx-s1 { display: block; font-family: G11, sans-serif; font-size: 44px; letter-spacing: 8px; color: #f2d470; text-shadow: 3px 3px 0 #08080e; animation: txslide .6s steps(6) both .1s; }
  .tx-s2 { display: block; margin-top: 6px; font-family: G9, sans-serif; font-size: 18px; color: #e6dfc8; animation: txslide .6s steps(6) both .25s; }
  @keyframes txband { from { transform: scaleY(0); } to { transform: none; } }
  @keyframes txslide { from { transform: translateX(-80px); opacity: 0; } to { transform: none; opacity: 1; } }
  body.tactics .endcard .t { color: #f2d470; }
`;
