import * as THREE from 'three';
import { createLook, PRESETS } from './core/look.js';
import { C } from './core/palette.js';
import { CAMERA, createCamera, fitCamera } from './scene/camera.js';
import { createDioramaOrbit } from './scene/orbit.js';
import { createTiles } from './scene/tiles.js';
import { fruitTree, palm, bush, flowers, grassTufts, rock, fern } from './scene/flora.js';
import { sheep } from './scene/fauna.js';
import { buildPerson, setPose } from './scene/peopleModel.js';
import { STAND } from './scene/poses.js';
import { SLAB } from './config.js';

/**
 * Style preview: one small corner of the garden rendered in the chosen preset
 * (?look=pixel | stroked-toon | pixel-stroke). Not the full scene.
 */
const preset = new URLSearchParams(location.search).get('look') || 'pixel';
const canvas = document.getElementById('stage');
if (preset === 'stroked-toon') canvas.style.imageRendering = 'auto';
const renderer = new THREE.WebGLRenderer({ canvas, antialias: preset === 'stroked-toon', alpha: true });
const look = createLook(PRESETS.includes(preset) ? preset : 'pixel', renderer);

const { hx, hz, thick } = SLAB;
CAMERA.fov = look.camera.fov;
CAMERA.azimuth = (look.camera.azimuth * Math.PI) / 180;
CAMERA.elevation = (look.camera.elevation * Math.PI) / 180;
CAMERA.target.set(0, 0.3, 0);
CAMERA.fillX = 0.9; CAMERA.fillY = 0.9;
const FIT = [];
for (const x of [-hx, hx]) for (const z of [-hz, hz]) for (const y of [-0.5, 0]) FIT.push(new THREE.Vector3(x, y, z));
FIT.push(new THREE.Vector3(-1.6, 4.6, -3.0), new THREE.Vector3(3.2, 4.2, -2.2), new THREE.Vector3(-5.5, 4.6, -3.5));

const scene = new THREE.Scene();
const camera = createCamera(1.6, FIT);
look.lights(scene);
renderer.clippingPlanes = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), hx + 0.01), new THREE.Plane(new THREE.Vector3(-1, 0, 0), hx + 0.01),
  new THREE.Plane(new THREE.Vector3(0, 0, 1), hz + 0.01), new THREE.Plane(new THREE.Vector3(0, 0, -1), hz + 0.01),
];

const L = [
  [4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2, 2],
  [4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 2, 1],
  [3, 3, 3, 3, 2, 2, 2, 2, 2, 1, 1, 1],
  [3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1, 1],
  [3, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1],
  [2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [2, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
];
const T = [
  'GggGgggGgggG',
  'gGgggddgggGg',
  'gggGgddggGgg',
  'gggggggppgggg',
  'ggggggppggGg',
  'gGggpppgggggg',
  'ggpppgggggGg',
  'gggggGgggggg',
].map((r) => r.slice(0, 12).split(''));
// The river: enters at the left, steps down three terraces, leaves at the right.
const RIVER = [[3, 0, 3], [3, 1, 3], [4, 1, 2], [4, 2, 2], [4, 3, 2], [5, 3, 1], [5, 4, 1], [5, 5, 1], [6, 5, 1], [6, 6, 0], [6, 7, 0], [6, 8, 0], [6, 9, 0], [6, 10, 0], [6, 11, 0]];
for (const [r, c, l] of RIVER) { T[r][c] = 'w'; L[r][c] = l; }
const tiles = createTiles(look, { levels: L, types: T, step: 0.5, base: -0.5 });
scene.add(tiles.group);
const terrain = { height: tiles.height };
const at = (r, c, dx = 0, dz = 0) => { const p = tiles.center(r, c); return [p.x + dx, p.z + dz]; };
const put = (obj, [x, z], yaw = 0) => { obj.position.set(x, terrain.height(x, z), z); obj.rotation.y = yaw; scene.add(obj); return obj; };

const tree = put(fruitTree(look, { seed: 4, scale: 0.85 }), at(1, 5, 0.1, 0));
put(palm(look, { seed: 2, lean: 0.4, scale: 0.85 }), at(1, 9), 2.4);
put(palm(look, { seed: 9, lean: 0.25, scale: 0.7 }), at(3, 10), 2.0);
put(palm(look, { seed: 5, lean: 0.3, scale: 0.75 }), at(0, 1), 1.0);
put(bush(look, { seed: 1 }), at(0, 3));
put(bush(look, { seed: 8, blossom: C.lilac, scale: 0.8 }), at(2, 8));
put(bush(look, { seed: 6, blossom: C.wool, scale: 0.7 }), at(7, 1));
put(bush(look, { seed: 16, scale: 0.75 }), at(5, 10));
put(bush(look, { seed: 17, blossom: C.goldBright, scale: 0.6 }), at(7, 9));
put(flowers(look, { seed: 3 }), at(2, 3));
put(flowers(look, { seed: 12, count: 8 }), at(4, 8));
put(flowers(look, { seed: 14, count: 8, colors: [C.goldBright, C.wool] }), at(7, 6));
put(rock(look, { scale: 1.0 }), at(2, 0, 0.1, 0.2));
put(rock(look, { scale: 0.7, yaw: 1.4 }), at(5, 2, 0.2, 0.2));
put(rock(look, { scale: 0.8, color: C.stonePale }), at(7, 4));
for (const [r, c, sc] of [[0, 0, 0.9], [0, 6, 0.8], [1, 2, 0.7], [1, 11, 0.9], [2, 10, 0.7], [3, 4, 0.8], [4, 0, 0.9], [5, 1, 0.7], [6, 0, 0.8], [7, 3, 0.9], [7, 7, 0.8], [7, 11, 0.9], [3, 11, 0.7], [6, 2, 0.6]]) put(fern(look, { seed: r * 12 + c, scale: sc }), at(r, c, Math.sin(r + c) * 0.15, Math.cos(r * c) * 0.15));
const tufts = [];
for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) {
  if (T[r][c] === 'w' || T[r][c] === 'p') continue;
  for (let k = 0; k < 2; k++) {
    const [x, z] = at(r, c, Math.sin(r * 3.1 + c * 1.7 + k * 2) * 0.38, Math.cos(r * 1.3 + c * 2.9 + k) * 0.38);
    tufts.push([x, terrain.height(x, z), z]);
  }
}
scene.add(grassTufts(look, tufts));

const S = (h) => look.mat(h);
const eve = buildPerson({ cloth: {}, skin: S(C.skin), leather: S(C.leafDark), eye: S(C.eye), mouth: S(C.fruitDark), bone: S(C.wool) },
  { skin: S(C.skin), hair: S(C.hairWarm), top: S(C.leafMid), bottom: S(C.leafMid), shoe: S(C.skinShade), sleeve: 'none', hairStyle: 'long' });
setPose(eve, { ...STAND, shoulderR: [-1.9, 0, 0.2], elbowR: [-0.3, 0, 0], head: [-0.25, 0.2, 0] });
put(eve.group, at(2, 5, -0.1, 0.1), -2.6);
const adam = buildPerson({ cloth: {}, skin: S(C.skinShade), leather: S(C.leafDark), eye: S(C.eye), mouth: S(C.fruitDark), bone: S(C.wool) },
  { skin: S(C.skinShade), hair: S(C.hair), top: S(C.skinShade), bottom: S(C.leafMid), shoe: S(C.skinDark), sleeve: 'none', hairStyle: 'short' });
setPose(adam, { ...STAND, head: [0, -0.3, 0], shoulderL: [-0.5, 0, -0.2], elbowL: [-0.6, 0, 0] });
put(adam.group, at(3, 6, 0.2, 0.1), -1.2);
put(sheep(look), at(4, 7, 0.1, 0), -0.6);
put(sheep(look, { scale: 0.75 }), at(5, 8, 0, 0.1), -1.6);

function resize() {
  const r = canvas.getBoundingClientRect();
  if (r.width < 2) return;
  fitCamera(camera, r.width / r.height, FIT);
  look.setSize(Math.round(r.width), Math.round(r.height));
}
resize();
const orbit = createDioramaOrbit(camera, canvas, { target: CAMERA.target.clone(), minDistance: 8, maxDistance: 120, maxPolarAngle: 1.45 });
window.addEventListener('resize', () => { resize(); orbit.controls.update(); });
const t0 = performance.now();
function tick() { tiles.update((performance.now() - t0) / 1000); look.render(scene, camera); requestAnimationFrame(tick); }
tick();
window.__diorama = { THREE, scene, camera, renderer, look, freeze() { look.render(scene, camera); } };
window.__dioramaReady = true;
