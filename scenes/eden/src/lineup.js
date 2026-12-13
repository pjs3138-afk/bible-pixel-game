import * as THREE from 'three';
import { createLook } from './core/look.js';
import { PixelPost } from './core/post.js';
import { C } from './core/palette.js';
import { CAMERA, createCamera, fitCamera } from './scene/camera.js';
import { createDioramaOrbit } from './scene/orbit.js';
import { createTiles } from './scene/tiles.js';
import { fern, flowers, grassTufts, bush } from './scene/flora.js';
import { sheep } from './scene/fauna.js';
import { makeAdam, makeEve, makeSerpent, makeCherub, flickerCherub, chibify } from './scene/cast.js';
const CHIBI = new URLSearchParams(location.search).get('chibi') !== '0';
import { setPose } from './scene/peopleModel.js';
import { STAND } from './scene/poses.js';

/** Cast sheet: everyone on one strip of garden tiles, with name plates and portraits. */
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
const look = createLook('pixel', renderer, { renderScale: 0.5 });
const scene = new THREE.Scene();
look.lights(scene);

const ROWS = 3, COLS = 9;
const L = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
const T = ['gGgggGggg', 'ggpppppgg', 'Gggggggg G'.replace(' ', '')].map((r) => r.slice(0, COLS).split(''));
const tiles = createTiles(look, { levels: L, types: T, step: 0.5, base: -0.5 });
scene.add(tiles.group);
const at = (r, c, dx = 0, dz = 0) => { const p = tiles.center(r, c); return new THREE.Vector3(p.x + dx, 0, p.z + dz); };
const face = Math.PI * 0.25; // toward the hero camera

const cast = [];
function stand(obj, pos, yaw, name, headY, portrait) {
  obj.position.copy(pos); obj.rotation.y = yaw; scene.add(obj);
  cast.push({ obj, name, headY, portrait });
}
const adam = makeAdam(look); if (CHIBI) chibify(adam); stand(adam.group, at(1, 1), face, '아담', CHIBI ? 1.6 : 2.0, adam);
const eve = makeEve(look); if (CHIBI) chibify(eve); stand(eve.group, at(1, 3, -0.2, 0), face - 0.2, '하와', CHIBI ? 1.6 : 2.0, eve);
setPose(eve, { ...STAND, shoulderL: [-0.4, 0, -0.25], elbowL: [-1.1, 0, 0], head: [0.05, -0.15, 0] });
const serpent = makeSerpent(look); stand(serpent, at(1, 4, 0.3, 0.1), face + 0.2, '뱀', 1.25, null);
const cherub = makeCherub(look); if (CHIBI) chibify(cherub); stand(cherub.group, at(1, 6, 0.1, 0), face, '그룹 (케루빔)', CHIBI ? 1.9 : 2.3, cherub);
flickerCherub(cherub, 0.6);
const sh1 = sheep(look); stand(sh1, at(1, 7, 0.4, 0.2), face + 0.5, '양', 1.15, null);
const sh2 = sheep(look, { scale: 0.72 }); sh2.position.copy(at(2, 8, 0, -0.2)); sh2.rotation.y = face - 0.4; scene.add(sh2);
for (const [r, c] of [[0, 0], [0, 5], [2, 2], [0, 8], [2, 6]]) { const f = fern(look, { seed: r * 9 + c, scale: 0.7 }); f.position.copy(at(r, c)); scene.add(f); }
const fl = flowers(look, { seed: 4 }); fl.position.copy(at(2, 4)); scene.add(fl);
const b = bush(look, { seed: 3, scale: 0.7 }); b.position.copy(at(0, 3)); scene.add(b);
const tufts = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (T[r][c] !== 'p') tufts.push([at(r, c).x + 0.3, 0, at(r, c).z - 0.2], [at(r, c).x - 0.25, 0, at(r, c).z + 0.3]);
scene.add(grassTufts(look, tufts));

CAMERA.fov = 20.5; CAMERA.azimuth = Math.PI / 4; CAMERA.elevation = (28 * Math.PI) / 180;
CAMERA.target.set(0, 0.6, 0); CAMERA.fillX = 0.92; CAMERA.fillY = 0.8;
const FIT = [];
for (const x of [-tiles.hx, tiles.hx]) for (const z of [-tiles.hz, tiles.hz]) for (const y of [-0.5, 2.6]) FIT.push(new THREE.Vector3(x, y, z));
const camera = createCamera(1.6, FIT);
renderer.clippingPlanes = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), tiles.hx + 0.01), new THREE.Plane(new THREE.Vector3(-1, 0, 0), tiles.hx + 0.01),
  new THREE.Plane(new THREE.Vector3(0, 0, 1), tiles.hz + 0.01), new THREE.Plane(new THREE.Vector3(0, 0, -1), tiles.hz + 0.01),
];

// Name plates follow the projected head positions.
const plates = cast.map((c) => {
  const d = document.createElement('div'); d.className = 'plate'; d.textContent = c.name; document.body.appendChild(d); return d;
});
function placePlates() {
  const r = canvas.getBoundingClientRect();
  cast.forEach((c, i) => {
    const v = c.obj.position.clone().add(new THREE.Vector3(0, c.headY + 0.35, 0)).project(camera);
    plates[i].style.left = `${r.left + (v.x * 0.5 + 0.5) * r.width}px`;
    plates[i].style.top = `${r.top + (-v.y * 0.5 + 0.5) * r.height}px`;
  });
}

function resize() {
  const r = canvas.getBoundingClientRect();
  fitCamera(camera, r.width / r.height, FIT);
  look.setSize(Math.round(r.width), Math.round(r.height));
  placePlates();
}
resize();
const orbit = createDioramaOrbit(camera, canvas, { target: CAMERA.target.clone(), minDistance: 6, maxDistance: 80, maxPolarAngle: 1.45, onChange: placePlates });
window.addEventListener('resize', resize);

// Portraits: the same scene through a close head camera, at 56 px, pixel-snapped.
const pc = document.createElement('canvas');
const pr = new THREE.WebGLRenderer({ canvas: pc, antialias: false, alpha: true, preserveDrawingBuffer: true });
pr.setPixelRatio(1); pr.shadowMap.enabled = true; pr.outputColorSpace = THREE.LinearSRGBColorSpace;
const pp = new PixelPost(pr, 256, 1); pp.setSize(56, 56);
const pcam = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
const row = document.querySelector('.portraits');
for (const c of cast) {
  const cell = document.createElement('figure');
  const img = document.createElement('img');
  if (c.portrait) {
    const hp = new THREE.Vector3(); c.portrait.joints.head.getWorldPosition(hp); hp.y += 0.12;
    const yaw = c.obj.rotation.y + 0.4;
    pcam.position.set(hp.x + Math.sin(yaw) * 1.25, hp.y + 0.06, hp.z + Math.cos(yaw) * 1.25);
    pcam.lookAt(hp.x, hp.y - 0.04, hp.z);
  } else {
    const hp = c.name === '뱀' ? serpent.userData.head.getWorldPosition(new THREE.Vector3()) : c.obj.position.clone().add(new THREE.Vector3(0, 0.6, 0.35));
    const yaw = c.obj.rotation.y + 0.3;
    pcam.position.set(hp.x + Math.sin(yaw) * 1.0, hp.y + 0.1, hp.z + Math.cos(yaw) * 1.0);
    pcam.lookAt(hp);
  }
  pp.render(scene, pcam);
  img.src = pc.toDataURL();
  const cap = document.createElement('figcaption'); cap.textContent = c.name;
  cell.append(img, cap); row.appendChild(cell);
}
// God speaks as light, never as a figure.
{
  const cv = document.createElement('canvas'); cv.width = cv.height = 56;
  const g = cv.getContext('2d'); g.fillStyle = '#3f3a33'; g.fillRect(0, 0, 56, 56);
  const pal = ['#fbe9a0', '#f2cf55', '#d6a62e', '#a8781e', '#6e4e33'];
  for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) {
    const dx = x - 27.5, dy = y - 27.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const v = r - Math.max(0, Math.cos(a * 8)) ** 6 * 10 + ((x + y) % 2) * 1.5;
    const i = v < 5 ? 0 : v < 9 ? 1 : v < 14 ? 2 : v < 20 ? 3 : v < 26 ? 4 : -1;
    if (i >= 0) { g.fillStyle = pal[i]; g.fillRect(x, y, 1, 1); }
  }
  const cell = document.createElement('figure'); const img = document.createElement('img'); img.src = cv.toDataURL();
  const cap = document.createElement('figcaption'); cap.textContent = '하나님 (빛으로 표현)';
  cell.append(img, cap); row.appendChild(cell);
}

function tick(now) { flickerCherub(cherub, now / 1000); look.render(scene, camera); requestAnimationFrame(tick); }
look.render(scene, camera);
requestAnimationFrame(tick);
window.__diorama = { THREE, scene, camera, renderer };
window.__dioramaReady = true;
