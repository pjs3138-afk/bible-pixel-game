/**
 * Tactics look for the episode player (JS picked mock-up "C", 2026-12-15).
 * Same episode data and engine; this module only restyles and adds:
 *  - painted map regraded (light from the upper left, chunky pixels), shown pixelated, camera 1.4x closer
 *  - faint tile grid, blue move range (MOVE tiles), gold tile cursor, bobbing marker over the heroine
 *  - navy windows with a light rim: unit status, command menu, turn order, tile info,
 *    and a bottom dialogue window with a framed portrait and a name tab
 * Genre conventions only; no frame art, fonts or pictures from any particular game.
 */
export const MOVE = 4;

const TERRAIN = { g: '풀밭', G: '풀밭', d: '흙길', w: '물', p: '길' };

/** Returns an episode override: globalThis.__episodeOverride = tacticsLook({...}). */
export function tacticsLook({ map, sheets = {}, faces = {}, zoom = 1.4 }) {
  return (ep) => {
    const sheetOf = (id, d) => (sheets[id] ? { ...d, sheet: sheets[id] } : d);
    const speakers = Object.fromEntries(Object.entries(ep.speakers).map(([k, v]) => [k, faces[k] ? { ...v, img: faces[k] } : v]));
    let dist = new Map();
    const k = (r, c) => `${r},${c}`;
    return {
      ...ep,
      backdrop: { ...ep.backdrop, src: map, rendering: 'pixelated' },
      view: { zoom },
      player: sheetOf('player', ep.player),
      npcs: ep.npcs.map((n) => sheetOf(n.id, n)),
      speakers,
      canWalk: (from, to) => dist.has(k(...to)) && dist.get(k(...to)) <= MOVE,
      extend: (api) => {
        const x = extend(api, { faces, speakers });
        return {
          frame: (t) => { dist = x.frame(t) ?? dist; },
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
      const talking = api.inScript() || !!document.querySelector('.talk:not([hidden]) .bal-slot:not([hidden]), .talk:not([hidden]) .narr:not([hidden])');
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
  .tx-face { width: 96px; height: 96px; border: 3px solid var(--rim); box-shadow: 0 0 0 3px var(--ink); overflow: hidden; background: #2a2420; }
  .tx-face img { width: 128px; height: 128px; margin: -8px 0 0 -16px; image-rendering: pixelated; display: block; }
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
  .tx-tface img { width: 96px; height: 96px; margin: -6px 0 0 -21px; image-rendering: pixelated; display: block; }
  .tx-tface.now { box-shadow: 0 0 0 3px var(--ink), 0 0 0 6px #f2d470; }
  .tx-tface span { position: absolute; right: 0; bottom: 0; font-family: G9, sans-serif; font-size: 15px; background: var(--ink); color: #f2d470; padding: 0 3px; }
  .tx-tile { right: 24px; bottom: 24px; width: 300px; padding: 12px 18px; }
  .tx-tname { color: #f2d470; font-size: 22px; }

  /* chapter badge and goal: top centre */
  body.tactics .hud { left: 50%; top: 24px; transform: translateX(-50%); align-items: center; z-index: 3; }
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
  body.tactics .face .pimg, body.tactics .face canvas { clip-path: none; filter: none; image-rendering: pixelated; }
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
  body.tactics .endcard .t { color: #f2d470; }
`;
