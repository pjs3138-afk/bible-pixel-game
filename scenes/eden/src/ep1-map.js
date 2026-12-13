import * as THREE from 'three';
import { createTiles } from './scene/tiles.js';
import { brickTex, turfTex, dryTex } from './core/tacticsTextures.js';
import { createSpriteActor } from './scene/spriteActor.js';
import { createModelPlacer } from './scene/models-core.js';
import { fruitTree } from './scene/flora.js';
import adamSheet from '../assets/sprites/adam-td.png';
import appleTree from '../assets/models/apple-tree-ef0ba0.glb';
import palmTree from '../assets/models/palm-tree-a307da.glb';
import fernPlant from '../assets/models/fern-plant-1559b8.glb';
import roundBush from '../assets/models/round-bush-cd2ac0.glb';
import mediumRock from '../assets/models/medium-rock-e08405.glb';

/**
 * Episode 1 map test in the manner of a remastered 90s tactics map: 3D cube
 * blocks wrapped in low-resolution textures, rendered small and upscaled with
 * smoothing so texels read as big soft pixels. Series rule: 12 x 8 tiles,
 * fixed isometric camera (45 degrees, about 30 degrees down), no rotation.
 */
const COLS = 12, ROWS = 8, STEP = 0.5;
const L = [
  [1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 2, 1],
  [1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 2, 1],
  [0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1],
  [0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
  [0, 0, 1, 2, 2, 2, 2, 2, 2, 1, 1, 0],
  [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
  [0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];
const T = [
  'gggGgggGGGgg',
  'ggggggggGGgg',
  'wggggddggggg',
  'wgggdddggggg',
  'wgggggdgggGg',
  'wgggggggggg g'.replace(' ', ''),
  'wggggggggggg',
  'wggGgggggggg',
].map((r) => r.split(''));

const SOFT = 0.34; // render scale; the page upscales with smoothing
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
renderer.setPixelRatio(SOFT);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const look = { mat: (hex, o = {}) => new THREE.MeshLambertMaterial({ color: hex, map: o.map ?? null }) };
const brick = brickTex(3);
const mk = (map) => new THREE.MeshLambertMaterial({ map });
const tiles = createTiles(look, {
  levels: L, types: T, step: STEP, base: -1.6, soilSplit: -1.6, bedDrop: 0.25, waterDrop: 0.08, lipColor: 0x3f5a26,
  mats: { grass0: mk(turfTex(7)), grass1: mk(turfTex(19, 0.25)), dirt: mk(dryTex(5)), cliff: mk(brick), soil: mk(brick), bed: look.mat(0x203a36) },
});
// Brick UVs: one texture repeat per tile width and per height step.
const scene = new THREE.Scene();
scene.add(tiles.group);

// Light: warm low sun from the upper left of the screen, olive sky fill.
scene.add(new THREE.HemisphereLight(0xc9c4a0, 0x3a3020, 1.1));
const sun = new THREE.DirectionalLight(0xffd59a, 2.6);
sun.position.set(-6, 9, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 40 });
sun.shadow.bias = -0.0008;
scene.add(sun);

const at = (r, c, dx = 0, dz = 0) => { const p = tiles.center(r, c); return [p.x + dx, p.z + dz]; };
const put = (obj, [x, z], yaw = 0) => { obj.position.set(x, tiles.height(x, z), z); obj.rotation.y = yaw; scene.add(obj); return obj; };
const { placeModel, ready } = createModelPlacer({ appleTree, palmTree, fernPlant, roundBush, mediumRock });
const M = (key, h, spot, yaw = 0) => put(placeModel(key, { height: h }), spot, yaw);

// Tree of knowledge in the middle of the top terrace; tree of life on the high back corner.
M('appleTree', 2.6, at(3, 5, 0.5, 0), 0.6);
const life = fruitTree(look, { seed: 4, scale: 0.7, fruit: 0xf2cf55, fruitShade: 0xd6a62e, leaves: [0x2d5a30, 0x386b35, 0x548f40], fruitCount: 12 });
put(life, at(0, 8, 0.5, 0.4));
M('palmTree', 2.6, at(1, 0), 1.0);
M('palmTree', 2.3, at(6, 10, 0, 0.2), 2.2);
M('palmTree', 2.0, at(0, 11), 4.0);
for (const [r, c, h, k] of [[5, 2, 0.5, 'fernPlant'], [4, 9, 0.45, 'fernPlant'], [1, 4, 0.5, 'roundBush'], [7, 6, 0.45, 'fernPlant'], [2, 10, 0.4, 'roundBush']])
  M(k, h, at(r, c, 0.1, -0.1), r + c);
M('mediumRock', 0.3, at(6, 4, 0.2, 0.2), 0.7);

// Adam: GPT sprite as a camera-facing unit.
const adam = createSpriteActor(adamSheet, { height: 1.05, aspect: 29 / 52, shadow: 0.2 });
put(adam.group, at(4, 4));
adam.yaw = Math.PI * 0.25;

// Fixed isometric camera: 45 degrees around, about 30 degrees down.
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
const AZ = Math.PI / 4, EL = (30 * Math.PI) / 180, D = 30;
camera.position.set(Math.sin(AZ) * Math.cos(EL) * D, Math.sin(EL) * D, Math.cos(AZ) * Math.cos(EL) * D);
camera.lookAt(0, 0.2, 0);
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  const zoom = Number(new URLSearchParams(location.search).get('zoom') || 1);
  const halfW = 8.4 / zoom, halfH = halfW * (h / w);
  Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

function frame(t) {
  tiles.update(t);
  adam.update(camera);
  renderer.render(scene, camera);
}
ready().then(() => { frame(0); window.__dioramaReady = true; });
(function loop() { frame(performance.now() / 1000); requestAnimationFrame(loop); })();
