import * as THREE from 'three';
import { createLook } from './core/look.js';
import { PixelPost } from './core/post.js';
import { C } from './core/palette.js';
import { CAMERA, createCamera, fitCamera } from './scene/camera.js';
import { createDioramaOrbit } from './scene/orbit.js';
import { createTiles } from './scene/tiles.js';
import { fruitTree, palm, bush, flowers, grassTufts, rock, fern } from './scene/flora.js';
import { sheep } from './scene/fauna.js';
import { buildPerson, setPose } from './scene/peopleModel.js';
import { STAND, walkPose, mixPose } from './scene/poses.js';
import { haloPlane } from './scene/detail.js';
import { createDialogueUI } from './ui/dialogue.js';
import { createSpriteActor } from './scene/spriteActor.js';
import { placeModel, poseClip, ready as modelsReady } from './scene/models.js';
import adamSheet from '../assets/sprites/adam.png';
import { clamp, smooth } from './config.js';

/**
 * Story-mode preview: one Eden scene played as a tactics-RPG cutscene.
 * Flat tiled garden, chunky pixels, a dialogue window with live pixel
 * portraits, a gold cursor over whoever or whatever the line is about.
 * Click / tap / Space / Enter advances. ?step=N&at=S freezes for QA.
 */
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
const look = createLook('pixel', renderer, { renderScale: 0.5 });

// Background props and animals come from free CC BY models (?models=0 shows the
// hand-built set instead).
const USE_MODELS = new URLSearchParams(location.search).get('models') !== '0';

// ---- map --------------------------------------------------------------------
const COLS = 12, ROWS = 8;
const L = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
const T = [
  'GggGgggGgggG',
  'gGgggggggGgg',
  'gggGgddggggg',
  'ggggddddgggg',
  'gggggddgpGgg',
  'gGgggggppggg',
  'ggggggpggggG',
  'gggGgggggggg',
].map((r) => r.split(''));
const RIVER = [[0, 9], [1, 9], [2, 9], [2, 10], [3, 10], [4, 10], [5, 10], [6, 10], [6, 11]];
const RIVER2 = [[7, 0], [7, 1], [6, 1], [6, 2], [6, 3], [7, 3], [7, 4]];
for (const [r, c] of [...RIVER, ...RIVER2]) T[r][c] = 'w';
const tiles = createTiles(look, { levels: L, types: T, step: 0.5, base: -0.5 });

const scene = new THREE.Scene();
scene.add(tiles.group);
look.lights(scene);
const { hx, hz } = tiles;
renderer.clippingPlanes = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), hx + 0.01), new THREE.Plane(new THREE.Vector3(-1, 0, 0), hx + 0.01),
  new THREE.Plane(new THREE.Vector3(0, 0, 1), hz + 0.01), new THREE.Plane(new THREE.Vector3(0, 0, -1), hz + 0.01),
];
const at = (r, c, dx = 0, dz = 0) => { const p = tiles.center(r, c); return [p.x + dx, p.z + dz]; };
const put = (obj, [x, z], yaw = 0) => { obj.position.set(x, tiles.height(x, z), z); obj.rotation.y = yaw; scene.add(obj); return obj; };

// Tree of life: gold fruit and a soft halo. Tree of knowledge: red fruit.
const lifeTree = put(fruitTree(look, { seed: 4, scale: 1.0, fruit: C.goldBright, fruitShade: C.gold, leaves: [C.leaf, C.leafMid, C.grassMid], fruitCount: 16 }), at(3, 5, 0.5, 0));
const glow = haloPlane(lifeTree, 3.2, 3.2, '242,207,85', 0.22, 0, 2.3, 0);
let knowTree;
if (!USE_MODELS) {
  knowTree = put(fruitTree(look, { seed: 11, scale: 0.85 }), at(1, 2, 0.2, 0.3));
  put(palm(look, { seed: 2, lean: 0.4, scale: 0.9 }), at(0, 7), 2.4);
  put(palm(look, { seed: 9, lean: 0.25, scale: 0.75 }), at(4, 11), 2.0);
  put(palm(look, { seed: 5, lean: 0.3, scale: 0.8 }), at(0, 0), 1.0);
  put(palm(look, { seed: 6, lean: 0.35, scale: 0.7 }), at(7, 9), 3.0);
  for (const [r, c, s, b] of [[0, 4, 0.8, C.pinkPale], [2, 11, 0.7, C.lilac], [5, 0, 0.8, C.wool], [7, 6, 0.7, C.goldBright], [1, 6, 0.6, null]])
    put(bush(look, { seed: r * 7 + c, scale: s, blossom: b }), at(r, c));
  for (const [r, c, s] of [[0, 2, 0.8], [1, 11, 0.9], [3, 0, 0.8], [4, 7, 0.6], [5, 4, 0.7], [6, 8, 0.7], [7, 11, 0.9], [2, 7, 0.6]])
    put(fern(look, { seed: r * 12 + c, scale: s }), at(r, c, 0.15, -0.1));
  put(flowers(look, { seed: 3 }), at(4, 3));
  put(flowers(look, { seed: 12, count: 8 }), at(2, 1, 0.3, 0.3));
  put(flowers(look, { seed: 14, count: 8, colors: [C.goldBright, C.wool] }), at(5, 6));
  put(rock(look, { scale: 0.9 }), at(1, 10, -0.1, 0.2));
  put(rock(look, { scale: 0.7, yaw: 1.4 }), at(7, 2, 0.3, -0.3));
} else {
  const M = (key, opts, spot, yaw = 0) => put(placeModel(key, { yaw, ...opts }), spot);
  knowTree = M('appleTree', { height: 3.1, tint: 0xc8f0b0 }, at(1, 2, 0.2, 0.3), 0.6);
  M('palmTree', { height: 3.4 }, at(0, 8, 0.2, -0.3), 5.5);
  M('palmTree', { height: 3.6 }, at(4, 11), 2.0);
  M('palmTree', { height: 3.8 }, at(0, 0), 1.0);
  M('myrtleBush', { height: 0.9 }, at(7, 9), 0.6);
  for (const [r, c, h, k] of [[0, 4, 0.8, 'roundBush'], [2, 11, 1.0, 'myrtleBush'], [5, 0, 0.9, 'myrtleBush'], [7, 6, 0.7, 'roundBush'], [1, 6, 0.6, 'roundBush']])
    M(k, { height: h }, at(r, c), r * 1.3 + c);
  for (const [r, c, h, k] of [[0, 2, 0.9, 'fernPlant'], [1, 11, 1.8, 'treeFern'], [3, 0, 0.8, 'fernPlant'], [4, 7, 0.6, 'fernPlant'], [5, 4, 0.7, 'fernPlant'], [6, 8, 0.7, 'fernPlant'], [7, 11, 2.0, 'treeFern'], [2, 7, 0.6, 'fernPlant']])
    M(k, { height: h }, at(r, c, 0.15, -0.1), r + c * 0.7);
  for (const [r, c, dx, dz] of [[4, 3, 0, 0], [4, 3, 0.3, 0.25], [2, 1, 0.3, 0.3], [5, 6, 0, 0], [5, 6, -0.25, 0.2], [3, 8, 0.1, 0.3]])
    M('wildflower', { height: 0.45 }, at(r, c, dx, dz), r * 2 + c);
  // River edge: reeds, lotus in the shallows, washed stones.
  M('cattail', { height: 1.0 }, at(1, 8, 0.38, 0.1));
  M('cattail', { height: 0.85 }, at(5, 9, 0.38, -0.2));
  M('cattail', { height: 0.9 }, at(5, 2, 0.1, 0.4));
  M('lotus', { height: 0.45 }, at(3, 10, 0, 0.1));
  M('lotus', { height: 0.4 }, at(7, 1, 0.1, 0));
  M('riverStones', { height: 0.25 }, at(6, 11, 0, 0.1));
  M('mediumRock', { height: 0.4 }, at(1, 10, -0.1, 0.2), 0.4);
  M('boulder', { height: 0.32 }, at(7, 2, 0.3, -0.3), 1.4);
}
const tufts = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  if (T[r][c] === 'w' || T[r][c] === 'p' || T[r][c] === 'd') continue;
  for (let k = 0; k < 2; k++) {
    const [x, z] = at(r, c, Math.sin(r * 3.1 + c * 1.7 + k * 2) * 0.38, Math.cos(r * 1.3 + c * 2.9 + k) * 0.38);
    tufts.push([x, tiles.height(x, z), z]);
  }
}
scene.add(grassTufts(look, tufts));

// ---- cast -------------------------------------------------------------------
const S = (h) => look.mat(h);
const adam = buildPerson({ cloth: {}, skin: S(C.skinShade), leather: S(C.leafDark), eye: S(C.eye), mouth: S(C.fruitDark), bone: S(C.wool) },
  { skin: S(C.skinShade), hair: S(C.hair), top: S(C.skinShade), bottom: S(C.leafMid), shoe: S(C.skinDark), sleeve: 'none', hairStyle: 'short' });
scene.add(adam.group);
// Map Adam is the pixel unit converted from the GPT turnaround (?sprite=0 shows
// the 3D figure instead). The 3D rig still drives position, facing and the
// portrait camera; it is hidden for the map render only.
const USE_SPRITE = new URLSearchParams(location.search).get('sprite') !== '0';
const adamUnit = createSpriteActor(adamSheet, { height: 1.95 });
adamUnit.group.visible = USE_SPRITE;
scene.add(adamUnit.group);
const eve = buildPerson({ cloth: {}, skin: S(C.skin), leather: S(C.leafDark), eye: S(C.eye), mouth: S(C.fruitDark), bone: S(C.wool) },
  { skin: S(C.skin), hair: S(C.hairWarm), top: S(C.leafMid), bottom: S(C.leafMid), shoe: S(C.skinShade), sleeve: 'none', hairStyle: 'long' });
scene.add(eve.group);
const eveGlow = haloPlane(scene, 2.2, 3.4, '251,233,160', 0, 0, 0, 0);
// The animals God brings to Adam (2:19): two sheep, then a lion, deer, fox and
// rabbit when the line calls them. Hand-built mode keeps only the two sheep.
const flock = USE_MODELS
  ? [['sheep', 0.8], ['sheep', 0.65], ['lion', 1.0], ['deer', 1.4], ['fox', 0.45], ['rabbit', 0.32]].map(([k, h]) => placeModel(k, { height: h }))
  : [sheep(look), sheep(look, { scale: 0.75 })];
for (const s of flock) scene.add(s);

// Gold tactics cursor: a spinning diamond that bobs over the current subject.
const cursor = new THREE.Group();
const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), look.mat(C.goldBright, { emissive: C.gold, emissiveIntensity: 0.35 }));
gem.scale.y = 1.6;
cursor.add(gem);
scene.add(cursor);

// ---- script -----------------------------------------------------------------
// Positions are tile coordinates [row, col, dx, dz]. Each step names where each
// actor ends up; motion is interpolated from the previous step's spot.
const P = {
  adamStart: at(4, 4, 0.1, 0.2), adamTree: at(2, 3, 0.4, 0.2), adamMeet: at(4, 6, 0.0, 0.2),
  sheepA0: at(6, 6, 0.4, 0.4), sheepB0: at(7, 7, 0.0, 0.2), sheepA1: at(4, 7, 0.4, 0.3), sheepB1: at(5, 7, 0.2, 0.3),
};
// Start and gathered spots per animal, in flock order.
const HERD0 = [P.sheepA0, P.sheepB0, at(7, 8, 0.2, 0.3), at(5, 8, 0.3, 0.1), at(7, 5, 0, 0.3), at(6, 4, 0.2, 0.2)];
const HERD1 = [P.sheepA1, P.sheepB1, at(3, 7, 0.4, -0.1), at(5, 5, 0.3, 0.3), at(5, 6, 0.4, 0.45), at(4, 7, -0.25, 0.6)];
const herdStart = HERD0.slice(0, flock.length), herdMet = HERD1.slice(0, flock.length);
const GOD = { name: '하나님', portrait: 'light' };
const STEPS = [
  { speaker: null, ref: '창세기 2:8', text: '하나님께서 동쪽 에덴에 동산을 일구시고, 손수 지으신 사람을 그곳에 두셨다.',
    cursor: 'adam', adam: P.adamStart, face: 'camera' },
  { speaker: null, ref: '창세기 2:9', text: '동산 한가운데에는 생명나무가 있었고, 선과 악을 알게 하는 나무도 있었다.',
    cursor: 'life', adam: P.adamStart, face: 'life' },
  { speaker: GOD, ref: '창세기 2:16', text: '동산에 있는 모든 나무의 열매는 네가 마음껏 먹어도 좋다.',
    cursor: 'adam', adam: P.adamStart, face: 'life' },
  { speaker: GOD, ref: '창세기 2:17', text: '그러나 선과 악을 알게 하는 나무의 열매만은 먹지 마라. 그것을 먹는 날에는 반드시 죽을 것이다.',
    cursor: 'know', adam: P.adamTree, face: 'know' },
  { speaker: null, ref: '창세기 2:19', text: '하나님께서 들짐승과 새들을 아담에게로 데려오셨다. 아담이 무엇이라고 부르는지 보시려는 것이었다.',
    cursor: 'sheep', adam: P.adamMeet, face: 'sheep', sheep: 'met' },
  { speaker: null, ref: '창세기 2:21–22', text: '하나님께서 아담을 깊이 잠들게 하시고, 그의 갈빗대 하나로 여자를 지으셔서 아담에게로 데려오셨다.',
    cursor: 'eve', adam: P.adamMeet, face: 'eve', sheep: 'met', eve: true },
  { speaker: null, ref: '창세기 2:23', text: '', cursor: 'adam', adam: P.adamMeet, face: 'eve', sheep: 'met', eve: true,
    choice: { prompt: '아담은 하와를 보고 무엇이라고 말했을까?', answer: 1, options: [
      '"너는 누구냐? 어디에서 왔느냐?"',
      '"드디어 나타났구나! 내 뼈에서 나온 뼈, 내 살에서 나온 살이로다."',
      '"이 동산은 내가 먼저 받았으니 저쪽으로 가거라."'] } },
  { speaker: { name: '아담', portrait: 'adam' }, ref: '창세기 2:23', text: '드디어 나타났구나! 내 뼈에서 나온 뼈, 내 살에서 나온 살이로다. 남자에게서 나왔으니 여자라 부르리라.',
    cursor: 'adam', adam: P.adamMeet, face: 'eve', sheep: 'met', eve: true },
];

function actorSpot(i, key, fallback) {
  for (let k = i; k >= 0; k--) if (STEPS[k][key]) return STEPS[k][key];
  return fallback;
}
const vec = ([x, z]) => new THREE.Vector3(x, tiles.height(x, z), z);
function moveAlong(from, to, t, speed = 1.1) {
  const a = vec(from), b = vec(to);
  const d = a.distanceTo(b);
  const k = d < 1e-3 ? 1 : clamp((t * speed) / d, 0, 1);
  return { pos: a.lerp(b, k), moving: k < 1 && d > 1e-3, dist: d * k, dir: b.sub(vec(from)) };
}
function yawTo(from, tx, tz) { return Math.atan2(tx - from.x, tz - from.z); }
const targetOf = (name) => {
  if (name === 'adam') return adam.group.position.clone().add(new THREE.Vector3(0, 2.15, 0));
  if (name === 'life') return lifeTree.position.clone().add(new THREE.Vector3(0, 4.0, 0));
  if (name === 'know') return knowTree.position.clone().add(new THREE.Vector3(0, 3.5, 0));
  if (name === 'eve') return eve.group.position.clone().add(new THREE.Vector3(0, 2.15, 0));
  if (name === 'sheep') return flock[0].position.clone().add(new THREE.Vector3(0, 1.1, 0));
  return null;
};

/** Pose the whole cast for step i at seconds `st` into that step. Pure function. */
function poseStep(i, st, clock) {
  const prev = Math.max(0, i - 1);
  const m = moveAlong(actorSpot(prev, 'adam', P.adamStart), actorSpot(i, 'adam', P.adamStart), st);
  adam.group.position.copy(m.pos);
  const step = STEPS[i];
  let yaw;
  if (m.moving) yaw = Math.atan2(m.dir.x, m.dir.z);
  else if (step.face === 'life') yaw = yawTo(m.pos, lifeTree.position.x, lifeTree.position.z);
  else if (step.face === 'know') yaw = yawTo(m.pos, knowTree.position.x, knowTree.position.z);
  else if (step.face === 'eve') yaw = yawTo(m.pos, eve.group.position.x, eve.group.position.z);
  else if (step.face === 'sheep') yaw = yawTo(m.pos, flock[0].position.x, flock[0].position.z);
  else yaw = Math.PI * 0.25;
  adam.group.rotation.y = yaw;
  const breathe = Math.sin(clock * 1.7) * 0.02;
  let pose = m.moving ? walkPose(m.dist * 3.2) : { ...STAND, torso: [0.03 + breathe, 0, 0] };
  if (!m.moving && step.speaker?.portrait === 'adam') pose = mixPose(pose, { ...STAND, shoulderR: [-0.9, 0, 0.25], elbowR: [-0.6, 0, 0] }, smooth(st * 2));
  if (!m.moving && step.speaker === GOD) pose = mixPose(pose, { ...STAND, head: [-0.35, 0, 0] }, smooth(st * 1.5));
  setPose(adam, pose);
  adamUnit.group.position.copy(m.pos);
  adamUnit.yaw = yaw;
  adamUnit.update(camera, { moving: m.moving, phase: m.dist * 3.2 });
  // Sheep: graze in place, then walk over when called.
  const herdAt = (j) => (actorSpot(j, 'sheep', null) ? herdMet : herdStart);
  flock.forEach((s, k) => {
    const from = herdAt(prev)[k];
    const to = herdAt(i)[k];
    const mm = moveAlong(from, to, Math.max(0, st - 0.4 - k * 0.5), 0.8);
    s.position.copy(mm.pos);
    s.rotation.y = mm.moving ? Math.atan2(mm.dir.x, mm.dir.z) : yawTo(mm.pos, adam.group.position.x, adam.group.position.z);
    if (USE_MODELS) {
      if (s.userData.clips) poseClip(s, mm.moving ? 'Walk' : 'Idle', mm.moving ? mm.dist * 1.1 : clock + k * 0.7);
      return;
    }
    const J = s.userData.joints;
    const ph = mm.dist * 9;
    J.legs.forEach((l, j) => { l.rotation.x = mm.moving ? Math.sin(ph + [0, Math.PI, Math.PI, 0][j]) * 0.45 : 0; });
    J.head.rotation.x = mm.moving ? 0 : 0.45 + Math.sin(clock * 1.3 + k * 2) * 0.12; // grazing nod
    J.body.position.y = 0.48 * (k ? 0.75 : 1) + (mm.moving ? Math.abs(Math.sin(ph)) * 0.02 : 0);
  });
  // Eve: formed in light beside Adam, then stands facing him.
  const eveSpot = vec(at(4, 5, -0.2, 0.5));
  const firstEve = STEPS.findIndex((x) => x.eve);
  const eveK = i < firstEve ? 0 : i > firstEve ? 1 : smooth((st - 0.6) / 1.6);
  eve.group.visible = eveK > 0.001;
  eve.group.position.copy(eveSpot);
  eve.group.scale.setScalar(0.001 + 0.999 * eveK);
  eve.group.rotation.y = yawTo(eveSpot, adam.group.position.x, adam.group.position.z);
  setPose(eve, { ...STAND, torso: [0.03 + Math.sin(clock * 1.5 + 1) * 0.02, 0, 0], head: [0.05, 0, 0] });
  eveGlow.position.set(eveSpot.x, eveSpot.y + 1.2, eveSpot.z);
  eveGlow.lookAt(camera.position);
  eveGlow.material.opacity = i === firstEve ? 0.55 * Math.sin(Math.PI * clamp((st - 0.2) / 2.6, 0, 1)) : 0;
  const tgt = targetOf(step.cursor);
  cursor.visible = !!tgt;
  if (tgt) {
    cursor.position.copy(tgt).add(new THREE.Vector3(0, Math.sin(clock * 3.2) * 0.08, 0));
    gem.rotation.y = clock * 2.2;
  }
  glow.material.opacity = 0.16 + 0.08 * Math.sin(clock * 1.4);
  tiles.update(clock);
}

// ---- camera, portrait ------------------------------------------------------------
CAMERA.fov = look.camera.fov;
CAMERA.azimuth = (look.camera.azimuth * Math.PI) / 180;
CAMERA.elevation = (look.camera.elevation * Math.PI) / 180;
CAMERA.target.set(0, 0.3, 0);
CAMERA.fillX = 0.9; CAMERA.fillY = 0.74;
const FIT = [];
for (const x of [-hx, hx]) for (const z of [-hz, hz]) for (const y of [-0.5, 0]) FIT.push(new THREE.Vector3(x, y, z));
FIT.push(new THREE.Vector3(0.5, 4.3, -0.5), new THREE.Vector3(-3.5, 3.6, -2.6));
const camera = createCamera(1.6, FIT);

const ui = createDialogueUI(document.body);
ui.setChapter('창세기 2장', '에덴동산');
const pCanvas = ui.el.canvas;
const pRenderer = new THREE.WebGLRenderer({ canvas: pCanvas, antialias: false, alpha: true });
pRenderer.setPixelRatio(1);
pRenderer.shadowMap.enabled = true;
pRenderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const pPost = new PixelPost(pRenderer, 256, 1);
pPost.setSize(56, 56);
pCanvas.style.width = pCanvas.style.height = '100%';
const pCam = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
const headPos = new THREE.Vector3();
function drawPortrait(kind, clock) {
  if (kind === 'light') { drawLight(pCanvas, clock); return; }
  const who = kind === 'eve' ? eve : adam;
  who.joints.head.getWorldPosition(headPos);
  headPos.y += 0.12;
  const yaw = who.group.rotation.y + 0.45;
  pCam.position.set(headPos.x + Math.sin(yaw) * 1.25, headPos.y + 0.08, headPos.z + Math.cos(yaw) * 1.25);
  pCam.lookAt(headPos.x, headPos.y - 0.04, headPos.z);
  const wasCursor = cursor.visible; cursor.visible = false;
  pRenderer.clippingPlanes = [];
  pPost.render(scene, pCam);
  cursor.visible = wasCursor;
}
// The voice of God is drawn as light, never as a figure: a pixel sunburst.
let lightCtx = null;
function drawLight(cv, clock) {
  if (!lightCtx) {
    const c2 = document.createElement('canvas'); c2.width = c2.height = 56;
    lightCtx = c2.getContext('2d');
  }
  const g = lightCtx, N = 56, cx = 28, cy = 28;
  g.fillStyle = '#3f3a33'; g.fillRect(0, 0, N, N);
  const pal = ['#fbe9a0', '#f2cf55', '#d6a62e', '#a8781e', '#6e4e33'];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - cx + 0.5, dy = y - cy + 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const ray = Math.max(0, Math.cos(a * 8 + clock * 0.8)) ** 6 * 10;
    const v = r - ray + ((x + y) % 2) * 1.5;
    const i = v < 5 ? 0 : v < 9 ? 1 : v < 14 ? 2 : v < 20 ? 3 : v < 26 ? 4 : -1;
    if (i >= 0) { g.fillStyle = pal[i]; g.fillRect(x, y, 1, 1); }
  }
  g.fillStyle = '#ffffff'; g.fillRect(cx - 2, cy - 2, 4, 4);
  // Blit through a 2D context on a sibling canvas: the WebGL canvas cannot take 2D.
  let overlay = cv.parentElement.querySelector('canvas.light');
  if (!overlay) { overlay = document.createElement('canvas'); overlay.className = 'light'; overlay.width = overlay.height = 56; cv.parentElement.appendChild(overlay); }
  overlay.getContext('2d').drawImage(lightCtx.canvas, 0, 0);
}

// ---- driver -----------------------------------------------------------------
const CPS = 18; // typed characters per second
let stepIndex = 0, stepStart = performance.now() / 1000, frozen = null;
function stepTime() { return frozen ? frozen.at : performance.now() / 1000 - stepStart; }
function goto(i) {
  stepIndex = clamp(i, 0, STEPS.length - 1);
  stepStart = performance.now() / 1000;
  ui.show(STEPS[stepIndex]);
  ui.setStep(stepIndex, STEPS.length);
  const s = STEPS[stepIndex];
  const isLight = s.speaker?.portrait === 'light';
  pCanvas.style.display = isLight ? 'none' : 'block';
  const ov = ui.el.portrait.querySelector('canvas.light');
  if (ov) ov.style.display = isLight ? 'block' : 'none';
}
// Demo autoplay: a line holds for HOLD seconds after it finishes typing; a
// choice moves its cursor across the options, then confirms the scripture line.
const HOLD = 2.4, CHOICE = { scan: 0.7, confirm: 3.4, hold: 2.0 };
function stepLength(s) {
  if (s.choice) return CHOICE.confirm + CHOICE.hold;
  return s.text.length / CPS + HOLD + (s.eve && !STEPS[STEPS.indexOf(s) - 1]?.eve ? 1.5 : 0);
}
function choiceState(s, st) {
  if (!s.choice) return null;
  const n = s.choice.options.length;
  const scanSteps = Math.floor(st / CHOICE.scan);
  const highlight = scanSteps < n ? scanSteps : s.choice.answer;
  return { highlight, picked: st >= CHOICE.confirm ? s.choice.answer : -1 };
}
let autoplay = true;
function advance() {
  const st = stepTime();
  if (STEPS[stepIndex].choice) { goto(stepIndex + 1); return; }
  if (st * CPS < ui.length()) { stepStart -= 1000; return; } // first press completes the line
  if (stepIndex < STEPS.length - 1) goto(stepIndex + 1); else goto(0);
}
ui.el.dlg.addEventListener('click', advance);
window.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); } });

function resize() {
  const r = canvas.getBoundingClientRect();
  if (r.width < 2) return;
  camera.clearViewOffset();
  fitCamera(camera, r.width / r.height, FIT);
  // Lift the board above the dialogue window so its front edge stays visible.
  const lift = Math.round(ui.el.dlg.getBoundingClientRect().height * 0.55);
  camera.setViewOffset(r.width, r.height, 0, lift, r.width, r.height);
  look.setSize(Math.round(r.width), Math.round(r.height));
}
resize();
const orbit = createDioramaOrbit(camera, canvas, { target: CAMERA.target.clone(), minDistance: 8, maxDistance: 120, maxPolarAngle: 1.45, onSelect: advance });
window.addEventListener('resize', () => { resize(); orbit.controls.update(); });

function frame() {
  const st = stepTime();
  const clock = frozen ? frozen.clock : performance.now() / 1000;
  poseStep(stepIndex, st, clock);
  const s0 = STEPS[stepIndex];
  ui.type(st * CPS);
  const cs = choiceState(s0, st);
  ui.choice(s0.choice ?? null, cs?.highlight ?? -1, cs?.picked ?? -1);
  ui.el.dlg.style.visibility = s0.choice ? 'hidden' : 'visible';
  if (autoplay && !frozen && st > stepLength(s0)) goto((stepIndex + 1) % STEPS.length);
  adam.group.visible = !USE_SPRITE;
  look.render(scene, camera);
  adam.group.visible = true;
  const wasUnit = adamUnit.group.visible; adamUnit.group.visible = false;
  const s = STEPS[stepIndex];
  if (s.speaker) drawPortrait(s.speaker.portrait, clock);
  adamUnit.group.visible = wasUnit;
}
function tick() { if (!frozen) frame(); requestAnimationFrame(tick); }

const q = new URLSearchParams(location.search);
goto(Number(q.get('step') ?? 0));
if (q.get('auto') === '0') autoplay = false;
if (q.has('at')) frozen = { at: Number(q.get('at')), clock: Number(q.get('at')) };
frame();
tick();
window.__diorama = {
  THREE, scene, camera, renderer, post: look.post,
  freeze(step, at = 30) { goto(step); frozen = { at, clock: at }; frame(); },
  play() { frozen = null; },
  steps: STEPS, stepLength, setAuto(v) { autoplay = v; },
  /** Deterministic render of demo time T (seconds from the start of step 0). */
  demo(T) { let i = 0; while (i < STEPS.length - 1 && T > stepLength(STEPS[i])) { T -= stepLength(STEPS[i]); i++; } goto(i); frozen = { at: T, clock: T + i * 7 }; frame(); return i; },
};
modelsReady().then(() => { frame(); window.__dioramaReady = true; });
