import * as THREE from 'three';
import { createTiles } from '../scene/tiles.js';
import { brickTex, turfTex, dryTex } from '../core/tacticsTextures.js';
import { createSpriteActor } from '../scene/spriteActor.js';
import { createPlayUI } from './ui.js';

/**
 * Episode player: the reusable frame for every Bible episode.
 * One 10 x 6 block map, one walking character, a few "event spots".
 * Click a tile to walk there; walk up to an event spot (or click it) and its
 * script runs in the dialogue window: lines, then a two-way choice quiz.
 *
 * An episode file only supplies data: map heights/types, blocked tiles,
 * decorations, the player sprite, and the scripts. See episodes/ep1.js.
 */
export function createEpisodePlayer(ep) {
  // A look variant (e.g. episodes/ep1-tactics.js) may restyle the same episode data.
  if (globalThis.__episodeOverride) ep = globalThis.__episodeOverride(ep);
  const { levels: L, types: T } = ep.map;
  const ROWS = L.length, COLS = L[0].length, STEP = ep.map.step ?? 0.5;

  // ---- renderer: small render target, upscaled softly by the page ----------
  // 3D layer render scale; the page upscales it smoothly so sprite pixels get the
  // same big, slightly soft look as the painted map (which is drawn as an <img>).
  const SOFT = ep.backdrop ? (ep.backdrop.spriteScale ?? 0.6) : 0.34;
  const canvas = document.getElementById('stage');
  // Painted map (GPT) behind the transparent 3D canvas. It was aligned to the
  // ?guide=1 render, so it is pinned to the same camera-space rectangle.
  let backdrop = null;
  if (ep.backdrop) {
    backdrop = document.createElement('img');
    backdrop.src = ep.backdrop.src;
    backdrop.className = 'backdrop';
    Object.assign(backdrop.style, { position: 'fixed', zIndex: 0, pointerEvents: 'none', imageRendering: ep.backdrop.rendering ?? 'auto' });
    canvas.before(backdrop);
    canvas.style.position = 'fixed'; canvas.style.zIndex = 1;
  }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(SOFT);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const look = { mat: (hex, o = {}) => new THREE.MeshLambertMaterial({ color: hex, map: o.map ?? null }) };
  const mk = (map) => new THREE.MeshLambertMaterial({ map });
  const brick = brickTex(3);
  const turf = [turfTex(7), turfTex(19, 0.25), dryTex(5)];
  const tiles = createTiles(look, {
    levels: L, types: T, step: STEP, base: -1.6, soilSplit: -1.6, bedDrop: 0.25, waterDrop: 0.08, lipColor: 0x3f5a26,
    mats: { grass0: mk(turf[0]), grass1: mk(turf[1]), dirt: mk(turf[2]), cliff: mk(brick), soil: mk(brick), bed: look.mat(0x203a36) },
  });
  const scene = new THREE.Scene();
  scene.add(tiles.group);
  scene.add(new THREE.HemisphereLight(0xc9c4a0, 0x3a3020, 1.1));
  const sun = new THREE.DirectionalLight(0xffd59a, 2.6);
  sun.position.set(...(ep.sun ?? [-7, 9, -2]));
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 40 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // ---- grid helpers ----------------------------------------------------------
  const inside = (r, c) => r >= 0 && c >= 0 && r < ROWS && c < COLS;
  const key = (r, c) => r * COLS + c;
  const blocked = new Set((ep.blocked ?? []).map(([r, c]) => key(r, c)));
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (T[r][c] === 'w') blocked.add(key(r, c));
  const walkable = (r, c) => inside(r, c) && !blocked.has(key(r, c));
  const tileY = (r, c) => tiles.center(r, c).y;
  const at = (r, c, dx = 0, dz = 0) => { const p = tiles.center(r, c); return [p.x + dx, p.z + dz]; };
  const put = (obj, [x, z], yaw = 0) => { obj.position.set(x, tiles.height(x, z), z); obj.rotation.y = yaw; scene.add(obj); return obj; };
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  /** Shortest walk (4 directions, climb or drop at most one level per step). */
  function findPath(from, to) {
    if (!walkable(...to)) return null;
    const prev = new Map([[key(...from), null]]);
    const q = [from];
    while (q.length) {
      const [r, c] = q.shift();
      if (r === to[0] && c === to[1]) break;
      for (const [dr, dc] of N4) {
        const nr = r + dr, nc = c + dc;
        if (!walkable(nr, nc) || prev.has(key(nr, nc)) || Math.abs(L[nr][nc] - L[r][c]) > 1) continue;
        prev.set(key(nr, nc), [r, c]);
        q.push([nr, nc]);
      }
    }
    if (!prev.has(key(...to))) return null;
    const path = [];
    for (let p = to; p; p = prev.get(key(...p))) path.unshift(p);
    return path;
  }

  // ---- episode decorations (trees, serpent, ...) ----------------------------
  if (ep.backdrop) tiles.group.visible = false; // blocks stay for heights and picking only
  const ctx = { THREE, scene, tiles, look, at, put };
  const decorated = ep.decorate(ctx); // { ready: Promise, spots: { id: Object3D }, update(t) }

  // ---- player ----------------------------------------------------------------
  const actorOf = (d) => createSpriteActor(d.sheet, { frames: d.frames ?? 4, height: d.height ?? 1.05, aspect: d.aspect, shadow: d.shadow ?? 0.32, fixedFrame: d.fixedFrame ?? null, mirror: d.mirror ?? false, rows: d.rows ?? 1, walkRows: d.walkRows ?? null, shade: d.shade ?? true });
  const player = actorOf(ep.player);
  // Other people and creatures standing on the map (not walking yet).
  const npcs = {};
  for (const d of ep.npcs ?? []) {
    const a = actorOf(d);
    put(a.group, at(...d.tile, ...(d.offset ?? [0, 0])));
    a.yaw = d.yaw ?? 0;
    a.height = d.height ?? 1.05;
    npcs[d.id] = a;
    blocked.add(key(...d.tile));
  }
  const me = { tile: [...ep.player.start], path: [], seg: 0, moving: false, onArrive: null };
  put(player.group, at(...me.tile));
  player.yaw = ep.player.yaw ?? Math.PI * 0.25;

  // ---- camera: fixed isometric (45 degrees around, about 30 degrees down) ---
  // Series rule: the long side (10 tiles) runs from screen lower left to upper right.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const AZ = ep.camera?.az ?? -Math.PI / 4, EL = (30 * Math.PI) / 180, D = 30;
  camera.position.set(Math.sin(AZ) * Math.cos(EL) * D, Math.sin(EL) * D, Math.cos(AZ) * Math.cos(EL) * D);
  camera.lookAt(0, 0.2, 0);
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    // Fit the whole board; leave the bottom quarter for the dialogue window.
    const fit = Math.max(0.85 * COLS, 0.95 * ROWS * (w / h));
    // view.zoom: a number, or fn(screen px per world unit at zoom 1) -> zoom (e.g. snap sprite texels to whole pixels)
    const z = ep.view?.zoom, halfW = fit / (typeof z === 'function' ? z(w / (2 * fit)) : (z ?? 1));
    const halfH = halfW * (h / w);
    Object.assign(camera, { left: -halfW, right: halfW, top: halfH * 1.08, bottom: -halfH * 1.22 });
    camera.updateProjectionMatrix();
    if (backdrop) {
      const f = ep.backdrop.frame, sx = w / (camera.right - camera.left), sy = h / (camera.top - camera.bottom);
      Object.assign(backdrop.style, { left: `${(-f.halfW - camera.left) * sx}px`, top: `${(camera.top - f.top) * sy}px`,
        width: `${2 * f.halfW * sx}px`, height: `${(f.top - f.bottom) * sy}px` });
    }
  }
  window.addEventListener('resize', resize);
  resize();

  // ---- tile cursor (hover) and destination marker ---------------------------
  function squareLoop(color, inset) {
    const s = 0.5 - inset;
    const g = new THREE.BufferGeometry().setFromPoints([[-s, -s], [s, -s], [s, s], [-s, s]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const m = new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color, transparent: true, depthTest: false }));
    m.renderOrder = 10;
    return m;
  }
  const hover = new THREE.Group();
  const hoverFill = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), new THREE.MeshBasicMaterial({ color: 0x6fb4ff, transparent: true, opacity: 0.28, depthWrite: false }));
  hoverFill.rotation.x = -Math.PI / 2;
  hover.add(hoverFill, squareLoop(0xffffff, 0.04), squareLoop(0x2a5fae, 0.08));
  hover.visible = false;
  scene.add(hover);
  const goal = squareLoop(0xf2cf55, 0.06);
  goal.visible = false;
  scene.add(goal);

  // Floating gold arrow over the next event spot (where to go).
  const arrowShape = new THREE.Shape([[-0.16, 0.22], [0.16, 0.22], [0.16, 0.1], [0.3, 0.1], [0, -0.2], [-0.3, 0.1], [-0.16, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), new THREE.MeshBasicMaterial({ color: 0xf2cf55, depthTest: false, side: THREE.DoubleSide }));
  const arrowEdge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(arrowShape.getPoints()), new THREE.LineBasicMaterial({ color: 0x1c1a17, depthTest: false }));
  arrow.add(arrowEdge);
  arrow.renderOrder = arrowEdge.renderOrder = 11;
  scene.add(arrow);

  // ---- picking ---------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  function pickTile(ev) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // Highest terrace first: along the view ray it is the nearest surface.
    const maxLv = Math.max(...L.flat());
    for (let lv = maxLv; lv >= 0; lv--) {
      plane.constant = -lv * STEP;
      if (!ray.ray.intersectPlane(plane, hit)) continue;
      const c = Math.floor((hit.x + tiles.hx) / tiles.size), r = Math.floor((hit.z + tiles.hz) / tiles.size);
      if (inside(r, c) && L[r][c] === lv) return [r, c];
    }
    return null;
  }
  function pickSpot() {
    for (const s of ep.spots) {
      const obj = decorated.spots?.[s.id] ?? npcs[s.id]?.group;
      if (!s.done && obj && ray.intersectObjects([].concat(obj), true).length) return s;
    }
    return null;
  }
  const spotOfTile = (r, c) => ep.spots.find((s) => !s.done && s.tiles.some(([a, b]) => a === r && b === c));
  const nearSpot = ([r, c]) => ep.spots.find((s) => !s.done && s.tiles.some(([a, b]) => Math.abs(a - r) <= 1 && Math.abs(b - c) <= 1));

  // ---- UI and script runner ----------------------------------------------------
  const ui = createPlayUI(document.body);
  // Balloons keep off the painted board: a small alpha mask of the backdrop
  // tells how much of a screen rectangle covers the map.
  if (backdrop) {
    const mask = document.createElement('canvas'); mask.width = 96; mask.height = 64;
    let alpha = null;
    const readMask = () => {
      const g = mask.getContext('2d', { willReadFrequently: true });
      g.clearRect(0, 0, 96, 64); g.drawImage(backdrop, 0, 0, 96, 64);
      alpha = g.getImageData(0, 0, 96, 64).data;
    };
    if (backdrop.complete) readMask(); else backdrop.addEventListener('load', readMask, { once: true });
    ui.setAvoid((r) => {
      if (!alpha) return 0;
      const b = backdrop.getBoundingClientRect();
      let hit = 0, n = 0;
      for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) {
        const x = r.left + (i + 0.5) / 10 * r.width, y = r.top + (j + 0.5) / 6 * r.height;
        const u = Math.floor((x - b.left) / b.width * 96), v = Math.floor((y - b.top) / b.height * 64);
        n++;
        if (u >= 0 && v >= 0 && u < 96 && v < 64 && alpha[(v * 96 + u) * 4 + 3] > 40) hit++;
      }
      return hit / n;
    });
  }
  ui.setChapter(ep.chapter.book, ep.chapter.place);
  let busy = false; // a script is running: no walking

  const portraitCam = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  const pRenderer = new THREE.WebGLRenderer({ canvas: ui.el.portraitCanvas, antialias: false, alpha: false });
  pRenderer.setPixelRatio(1);
  pRenderer.setSize(48, 48, false);
  pRenderer.shadowMap.enabled = true;
  pRenderer.outputColorSpace = THREE.SRGBColorSpace;
  pRenderer.setClearColor(0x3f3a33);
  const camDir = camera.position.clone().normalize();
  const tmp = new THREE.Vector3();
  function drawPortrait(who) {
    if (!who) return;
    if (npcs[who]) { tmp.copy(npcs[who].group.position); tmp.y += npcs[who].height * 0.75; }
    else if (who === 'player') tmp.copy(player.group.position).add(new THREE.Vector3(0, 0.78, 0));
    else decorated.portraitTarget?.(who, tmp);
    portraitCam.position.copy(tmp).addScaledVector(camDir, who === 'player' ? 2.2 : 2.6);
    portraitCam.position.y -= who === 'player' ? 0.35 : 0.15;
    portraitCam.lookAt(tmp);
    const vis = [hover.visible, goal.visible, arrow.visible];
    hover.visible = goal.visible = arrow.visible = false;
    const yaw = player.yaw;
    if (who === 'player') player.yaw = Math.atan2(camDir.x, camDir.z) + 0.4; // portrait shows the face
    player.update(portraitCam);
    player.yaw = yaw;
    pRenderer.render(scene, portraitCam);
    player.update(camera);
    [hover.visible, goal.visible, arrow.visible] = vis;
  }

  const speakers = ep.speakers;
  async function runScript(lines) {
    busy = true;
    hover.visible = false;
    for (let i = 0; i < lines.length; i++) {
      const s = lines[i];
      if (s.choice) {
        for (;;) {
          const sp = speakers[s.choice.who];
          const pick = await ui.choose({ ...s.choice, speaker: sp, onPortrait: portraitFn(sp), side: sideOf(s.choice.who), anchor: anchorOf(s.choice.who) });
          const opt = s.choice.options[pick];
          if (opt.reply) await runLines(opt.reply);
          if (opt.correct) break;
        }
      } else {
        await runLines([s]);
      }
    }
    ui.hideDialogue();
    busy = false;
  }
  // Heroine speaks from the bottom-left balloon, everyone else from the top right.
  const sideOf = (who) => (who === 'player' ? 'bottom' : 'top');
  // Screen point just above the speaker's head, for the balloon tail.
  const anchorV = new THREE.Vector3();
  function anchorOf(who) {
    const a = who === 'player' ? { group: player.group, h: ep.player.height ?? 1.05 } : npcs[who] ? { group: npcs[who].group, h: npcs[who].height } : null;
    if (!a) return null;
    return () => {
      anchorV.copy(a.group.position); anchorV.project(camera);
      const fy = (1 - anchorV.y) / 2 * innerHeight; // feet
      anchorV.copy(a.group.position); anchorV.y += a.h * 1.05;
      anchorV.project(camera);
      return { x: (anchorV.x + 1) / 2 * innerWidth, y: (1 - anchorV.y) / 2 * innerHeight, fy };
    };
  }
  // Painted portrait image if the speaker has one, else a live render of the map figure.
  function portraitFn(sp) {
    if (!sp) return null;
    if (sp.img) return () => ui.portraitImage(sp.img);
    return () => { ui.portraitImage(null); drawPortrait(sp.portrait); };
  }
  async function runLines(lines) {
    for (const s of lines) {
      if (s.end) { await ui.endCard(s.end); continue; }
      if ('hint' in s) { ui.setHint(s.hint); continue; }
      const sp = s.who ? speakers[s.who] : null;
      await ui.say({ name: sp?.name, text: s.text, ref: s.ref, onPortrait: portraitFn(sp), side: sideOf(s.who), anchor: anchorOf(s.who) });
    }
  }

  // ---- input -------------------------------------------------------------------
  function walkTo(target, onArrive) {
    const path = findPath(me.tile, target);
    if (!path) return false;
    me.path = path; me.seg = 0; me.segT = 0; me.moving = path.length > 1; me.onArrive = onArrive;
    goal.visible = me.moving;
    goal.position.set(tiles.center(...target).x, tileY(...target) + 0.02, tiles.center(...target).z);
    if (!me.moving) arrived();
    return true;
  }
  /** Nearest walkable tile next to an event spot, by walking distance. */
  function approach(spot) {
    let best = null;
    // Preferred standing tiles first (so the player does not hide the speaker).
    for (const t of spot.stand ?? []) {
      const p = findPath(me.tile, t);
      if (p && (!best || p.length < best.length)) best = p;
    }
    if (best) return best[best.length - 1];
    for (const [r, c] of spot.tiles) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (Math.abs(dr) + Math.abs(dc) !== 1) continue;
      const p = findPath(me.tile, [r + dr, c + dc]);
      if (p && (!best || p.length < best.length)) best = p;
    }
    return best ? best[best.length - 1] : null;
  }
  function arrived() {
    me.moving = false; goal.visible = false;
    const cb = me.onArrive; me.onArrive = null;
    const spot = nearSpot(me.tile);
    if (cb) cb();
    else if (spot) trigger(spot);
  }
  const onTile = (list) => list?.some(([r, c]) => r === me.tile[0] && c === me.tile[1]);
  function trigger(spot) {
    if (spot.stand && !onTile(spot.stand)) {
      const dest = approach(spot);
      if (dest && !(dest[0] === me.tile[0] && dest[1] === me.tile[1])) { walkTo(dest, () => trigger(spot)); return; }
    }
    const [r, c] = spot.tiles[0];
    const p = tiles.center(r, c);
    const q = player.group.position;
    player.yaw = Math.atan2(p.x - q.x, p.z - q.z);
    spot.done = true;
    runScript(spot.script).then(() => { if (spot.after) runLines(spot.after); });
  }
  function onClick(ev) {
    if (busy || me.moving) return;
    ray.setFromCamera(ndc, camera);
    const t = pickTile(ev);
    const spot = pickSpot() ?? (t && spotOfTile(...t));
    if (spot) {
      const dest = approach(spot);
      if (dest) walkTo(dest, () => trigger(spot));
      return;
    }
    if (t && (!ep.canWalk || ep.canWalk(me.tile, t))) walkTo(t);
  }
  canvas.addEventListener('pointermove', (ev) => {
    const t = busy ? null : pickTile(ev);
    hover.visible = !!t && walkable(...t);
    if (hover.visible) hover.position.set(tiles.center(...t).x, tileY(...t) + 0.02, tiles.center(...t).z);
    canvas.style.cursor = hover.visible || (t && spotOfTile(...t)) ? 'pointer' : 'default';
  });
  canvas.addEventListener('click', onClick);

  // ---- frame loop --------------------------------------------------------------
  const SPEED = 3.2; // tiles per second
  let last = performance.now() / 1000;
  function step(t) {
    const dt = Math.min(0.05, t - last); last = t;
    if (me.moving) {
      me.segT += dt * SPEED;
      while (me.segT >= 1 && me.moving) {
        me.segT -= 1; me.seg++;
        me.tile = me.path[me.seg];
        if (me.seg >= me.path.length - 1) { me.segT = 0; arrived(); }
      }
      if (me.moving) {
        const a = tiles.center(...me.path[me.seg]), b = tiles.center(...me.path[me.seg + 1]);
        const k = me.segT, ya = a.y, yb = b.y;
        // Climb or drop in the middle of the step, with a little hop.
        const y = ya + (yb - ya) * THREE.MathUtils.smoothstep(k, 0.3, 0.7) + Math.sin(k * Math.PI) * (ya !== yb ? 0.25 : 0);
        player.group.position.set(a.x + (b.x - a.x) * k, y, a.z + (b.z - a.z) * k);
        player.yaw = Math.atan2(b.x - a.x, b.z - a.z);
      }
    }
    if (!me.moving) { const p = tiles.center(...me.tile); player.group.position.set(p.x, p.y, p.z); }
    // Arrow over the next unfinished spot.
    const next = ep.spots.find((s) => !s.done);
    arrow.visible = !!next && !busy;
    if (next) {
      if (decorated.arrowAnchor) decorated.arrowAnchor(next.id, tmp);
      else { const n = npcs[next.id]; tmp.copy(n.group.position); tmp.y += n.height + 0.15; }
      arrow.position.set(tmp.x, tmp.y + 0.15 + Math.abs(Math.sin(t * 3)) * 0.18, tmp.z);
      arrow.quaternion.copy(camera.quaternion);
    }
    hoverFill.material.opacity = 0.2 + 0.12 * Math.sin(t * 5);
    tiles.update(t);
    decorated.update?.(t);
    player.update(camera, { moving: me.moving, phase: t * 12 });
    for (const a of Object.values(npcs)) a.update(camera);
    ext?.frame?.(t);
    renderer.render(scene, camera);
    ui.tick(t);
  }
  // ?guide=1: plain layout guide for painting a matching 2D map in GPT
  // (flat colours, faint tile grid, coloured start / walk / tree tiles, no UI).
  const GUIDE = new URLSearchParams(location.search).get('guide') === '1';
  if (GUIDE) {
    renderer.setPixelRatio(1); resize();
    backdrop?.remove(); tiles.group.visible = true;
    for (const o of [...scene.children]) if (o !== tiles.group && !o.isLight) o.visible = false;
    tiles.group.traverse((m) => {
      if (!m.isMesh || !m.material.map) return;
      const map = m.material.map;
      const color = map === brick ? 0xb08a5a : turf.includes(map) ? 0x8f9c78 : 0x3a78b0;
      m.material = new THREE.MeshLambertMaterial({ color });
    });
    const g = ep.guide ?? {};
    const mark = ([r, c], color) => {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), new THREE.MeshBasicMaterial({ color }));
      q.rotation.x = -Math.PI / 2;
      const p = tiles.center(r, c); q.position.set(p.x, p.y + 0.01, p.z);
      scene.add(q);
    };
    for (const t of g.walk ?? []) mark(t, 0xe9dca0);
    if (g.start) mark(g.start, 0x3d7fd6);
    for (const t of g.tree ?? []) mark(t, 0xd64a3d);
    const pts = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const p = tiles.center(r, c), y = p.y + 0.02, h = 0.5;
      pts.push(p.x - h, y, p.z - h, p.x + h, y, p.z - h, p.x + h, y, p.z - h, p.x + h, y, p.z + h,
        p.x + h, y, p.z + h, p.x - h, y, p.z + h, p.x - h, y, p.z + h, p.x - h, y, p.z - h);
    }
    const grid = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
      new THREE.LineBasicMaterial({ color: 0x4a4a40, transparent: true, opacity: 0.45 }));
    scene.add(grid);
    document.querySelectorAll('.hud,.dlg').forEach((e) => { e.style.display = 'none'; });
    document.body.style.background = '#ffffff';
    renderer.render(scene, camera);
    window.__guideReady = true;
    return;
  }
  // Look variants add their own map overlays and panels through this hook.
  const ext = ep.extend?.({ THREE, scene, camera, canvas, tiles, levels: L, types: T, rows: ROWS, cols: COLS, me, player, npcs, ui, findPath, walkable, pickTile, trigger, approach, spots: ep.spots, isBusy: () => busy || me.moving, inScript: () => busy, hover, speakers: ep.speakers });
  decorated.ready.then(() => {
    step(performance.now() / 1000);
    window.__playReady = true;
    runLines(ep.intro).then(() => ext?.introDone?.());
  });
  (function loop() { step(performance.now() / 1000); requestAnimationFrame(loop); })();

  // QA hooks
  window.__play = { walkTo, findPath, me, spots: ep.spots, ui, pickTile: (x, y) => pickTile({ clientX: x, clientY: y }), project: (r, c) => { const p = tiles.center(r, c); const v = new THREE.Vector3(p.x, p.y, p.z).project(camera); return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight]; } };
}
