import * as THREE from 'three';
import { C } from '../core/palette.js';
import { mulberry32 } from '../core/geometry.js';

/**
 * Authored plants. Every builder returns a Group with its origin on the ground
 * at the trunk/stem base, so placement is a single position + ground height.
 */
const cache = new Map();
function M(look, hex, o) {
  const k = `${hex}|${JSON.stringify(o ?? {})}`;
  if (!cache.has(k)) cache.set(k, look.mat(hex, o));
  return cache.get(k);
}
function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

/** Tapered branch between two points. */
function limb(parent, a, b, r0, r1, mat) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, 7, 1);
  g.translate(0, len / 2, 0);
  const m = shadowed(new THREE.Mesh(g, mat));
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  parent.add(m);
  // Knuckle at the joint so bends never open a gap.
  const k = shadowed(new THREE.Mesh(new THREE.SphereGeometry(r1 * 1.05, 7, 5), mat));
  k.position.copy(b);
  parent.add(k);
  return m;
}

/** Leaf clump: a few faceted blobs around a centre, darker underneath. */
function clump(parent, x, y, z, r, mats, rand) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const n = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand();
    const rr = r * (0.55 + rand() * 0.35);
    const m = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 1), mats[i % mats.length]));
    m.position.set(Math.cos(a) * r * 0.55, (rand() - 0.35) * r * 0.5, Math.sin(a) * r * 0.55);
    m.scale.set(1, 0.78, 1);
    g.add(m);
  }
  const top = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.72, 1), mats[mats.length - 1]));
  top.position.y = r * 0.32;
  top.scale.set(1, 0.8, 1);
  g.add(top);
  parent.add(g);
  return g;
}

/**
 * Broad fruit tree: buttressed trunk, three main limbs, leaf clumps and fruit
 * hanging on short stems under the canopy. `fruit` picks the fruit colour set.
 */
export function fruitTree(look, opts = {}) {
  const rand = mulberry32(opts.seed ?? 7);
  const s = opts.scale ?? 1;
  const g = new THREE.Group();
  const bark = M(look, C.bark), barkL = M(look, C.barkLight);
  const leaves = opts.leaves ?? [C.leaf, C.leafMid, C.grassDark];
  const leafMats = leaves.map((h) => M(look, h));
  const fruitMat = M(look, opts.fruit ?? C.fruitBright, { roughness: 0.4 });
  const fruitDark = M(look, opts.fruitShade ?? C.fruit, { roughness: 0.4 });
  const stem = M(look, C.soil, { outline: false });
  const V = (x, y, z) => new THREE.Vector3(x * s, y * s, z * s);

  // Roots flare into the ground.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    limb(g, V(Math.cos(a) * 0.42, -0.05, Math.sin(a) * 0.42), V(Math.cos(a) * 0.08, 0.38, Math.sin(a) * 0.08), 0.07 * s, 0.11 * s, bark);
  }
  limb(g, V(0, -0.05, 0), V(0.05, 1.2, 0.02), 0.2 * s, 0.15 * s, bark);
  // Bark scar: a lighter knot on the camera side.
  const knot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.06 * s, 7, 5), barkL));
  knot.position.copy(V(0.12, 0.7, 0.12));
  g.add(knot);
  const tips = [];
  const limbs = [[-0.75, 2.05, 0.3], [0.8, 2.0, -0.25], [0.1, 2.35, -0.7], [0.25, 2.25, 0.75]];
  for (const [x, y, z] of limbs) {
    const mid = V(x * 0.5, 1.6, z * 0.5);
    limb(g, V(0.05, 1.18, 0.02), mid, 0.13 * s, 0.085 * s, bark);
    limb(g, mid, V(x, y, z), 0.085 * s, 0.05 * s, bark);
    tips.push(V(x, y, z));
  }
  const canopy = [];
  for (const t of tips) canopy.push(clump(g, t.x, t.y + 0.15 * s, t.z, 0.62 * s, leafMats, rand));
  canopy.push(clump(g, 0.05 * s, 2.75 * s, 0, 0.75 * s, leafMats, rand));
  // Fruit: hang under and around the canopy rim, where they read against leaves.
  const fruits = [];
  const fruitGeo = new THREE.SphereGeometry(0.085 * s, 10, 8);
  for (let i = 0; i < (opts.fruitCount ?? 14); i++) {
    const t = tips[i % tips.length];
    const a = rand() * Math.PI * 2;
    const r = (0.35 + rand() * 0.35) * s;
    const fx = t.x + Math.cos(a) * r, fz = t.z + Math.sin(a) * r, fy = t.y - (0.15 + rand() * 0.25) * s;
    const f = shadowed(new THREE.Mesh(fruitGeo, i % 3 ? fruitMat : fruitDark));
    f.position.set(fx, fy, fz);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * s, 0.008 * s, 0.1 * s, 4), stem);
    st.position.set(0, 0.11 * s, 0);
    f.add(st);
    g.add(f);
    fruits.push(f);
  }
  g.userData = { fruits, canopy, tips };
  return g;
}

/** Date palm: segmented curved trunk, crown of arching fronds, date clusters. */
export function palm(look, opts = {}) {
  const rand = mulberry32(opts.seed ?? 3);
  const s = opts.scale ?? 1;
  const g = new THREE.Group();
  const bark = M(look, C.barkLight), barkD = M(look, C.bark);
  const frondMats = [M(look, C.palm), M(look, C.palmDark), M(look, C.leafMid)];
  const lean = opts.lean ?? 0.35;
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    pts.push(new THREE.Vector3(Math.sin(u * 1.3) * lean * s, u * 3.0 * s, 0));
  }
  for (let i = 0; i < 8; i++) {
    const r0 = (0.13 - i * 0.006) * s;
    limb(g, pts[i], pts[i + 1], r0, r0 * 0.92, i % 2 ? bark : barkD);
    // Ring scar per segment.
    const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(r0 * 1.02, 0.018 * s, 4, 10), barkD));
    ring.position.copy(pts[i + 1]);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  }
  const top = pts[8];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.3;
    const frond = new THREE.Group();
    frond.position.copy(top);
    frond.rotation.y = a;
    let prev = new THREE.Vector3(0, 0, 0);
    const len = (1.25 + rand() * 0.3) * s;
    for (let k = 1; k <= 5; k++) {
      const u = k / 5;
      const p = new THREE.Vector3(u * len, (0.3 * Math.sin(u * 2.4) - u * u * 0.95) * s, 0);
      const w = (0.24 * Math.sin(u * Math.PI * 0.9) + 0.04) * s;
      const leaf = shadowed(new THREE.Mesh(new THREE.BoxGeometry(prev.distanceTo(p) + 0.02, 0.014 * s, w * 1.5), frondMats[(i + k) % 3]));
      leaf.position.copy(prev).add(p).multiplyScalar(0.5);
      leaf.rotation.z = Math.atan2(p.y - prev.y, p.x - prev.x);
      leaf.rotation.x = (k % 2 ? 0.25 : -0.25);
      frond.add(leaf);
      prev = p;
    }
    g.add(frond);
  }
  const dates = M(look, C.amber);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.5;
    const cl = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.11 * s, 0), dates));
    cl.position.set(top.x + Math.cos(a) * 0.15 * s, top.y - 0.12 * s, Math.sin(a) * 0.15 * s);
    g.add(cl);
  }
  return g;
}

/** Flowering bush: low clumps with blossoms sitting on the outer faces. */
export function bush(look, opts = {}) {
  const rand = mulberry32(opts.seed ?? 11);
  const s = opts.scale ?? 1;
  const g = new THREE.Group();
  const leafMats = [M(look, C.leafMid), M(look, C.grassDark), M(look, C.grass)];
  const c = clump(g, 0, 0.32 * s, 0, 0.42 * s, leafMats, rand);
  if (opts.blossom !== null) {
    const bm = M(look, opts.blossom ?? C.pinkPale);
    const cm = M(look, C.goldBright, { outline: false });
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2, e = rand() * 0.9 + 0.1;
      const r = 0.42 * s;
      const f = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 * s, 0), bm));
      f.position.set(Math.cos(a) * r * Math.cos(e), 0.32 * s + Math.sin(e) * r * 0.8, Math.sin(a) * r * Math.cos(e));
      const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 5, 4), cm);
      ctr.position.y = 0.04 * s;
      f.add(ctr);
      g.add(f);
    }
  }
  return g;
}

/** Wildflower patch: stems with a coloured head each. */
export function flowers(look, opts = {}) {
  const rand = mulberry32(opts.seed ?? 5);
  const g = new THREE.Group();
  const stem = M(look, C.grassDark, { outline: false });
  const heads = (opts.colors ?? [C.pink, C.lilac, C.goldBright, C.wool]).map((h) => M(look, h));
  const n = opts.count ?? 10;
  for (let i = 0; i < n; i++) {
    const x = (rand() - 0.5) * (opts.w ?? 0.8), z = (rand() - 0.5) * (opts.d ?? 0.6);
    const h = 0.12 + rand() * 0.12;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, h, 4), stem);
    st.position.set(x, h / 2, z);
    g.add(st);
    const hd = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), heads[i % heads.length]));
    hd.position.set(x, h + 0.02, z);
    g.add(hd);
  }
  return g;
}

/** Grass tufts as one instanced mesh of thin blades. */
export function grassTufts(look, spots, opts = {}) {
  const rand = mulberry32(opts.seed ?? 21);
  const geo = new THREE.ConeGeometry(0.03, 0.22, 3);
  geo.translate(0, 0.11, 0);
  const mat = M(look, C.sprout, { outline: false });
  const per = 5;
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length * per);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let i = 0;
  for (const [x, y, z] of spots) {
    for (let k = 0; k < per; k++) {
      e.set((rand() - 0.5) * 0.6, rand() * 6, (rand() - 0.5) * 0.6);
      q.setFromEuler(e);
      const sc = 0.6 + rand() * 0.7;
      m.compose(new THREE.Vector3(x + (rand() - 0.5) * 0.12, y - 0.01, z + (rand() - 0.5) * 0.12), q, new THREE.Vector3(1, sc, 1));
      mesh.setMatrixAt(i++, m);
    }
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** River stone: a squashed faceted solid with a lighter cap. */
export function rock(look, opts = {}) {
  const s = opts.scale ?? 1;
  const g = new THREE.Group();
  const r = shadowed(new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 * s, 0), M(look, opts.color ?? C.stoneLight)));
  r.scale.set(1.2, 0.62, 0.95);
  r.rotation.y = opts.yaw ?? 0.4;
  r.position.y = 0.08 * s;
  g.add(r);
  const moss = shadowed(new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 * s, 0), M(look, C.grassDark)));
  moss.scale.set(1.3, 0.35, 1.0);
  moss.position.set(-0.06 * s, 0.24 * s, 0.02 * s);
  g.add(moss);
  return g;
}

/** Fern / cycad clump: arching blades from a low crown, the tactics-map shrub. */
export function fern(look, opts = {}) {
  const rand = mulberry32(opts.seed ?? 31);
  const s = opts.scale ?? 1;
  const g = new THREE.Group();
  const mats = [M(look, C.leafMid), M(look, C.grassDark), M(look, C.grass)];
  const n = 11;
  for (let i = 0; i < n; i++) {
    const blade = new THREE.Group();
    blade.rotation.y = (i / n) * Math.PI * 2 + rand() * 0.4;
    const len = (0.45 + rand() * 0.2) * s;
    const up = 0.5 + rand() * 0.6;
    let prev = new THREE.Vector3(0, 0.05 * s, 0);
    for (let k = 1; k <= 4; k++) {
      const u = k / 4;
      const p = new THREE.Vector3(u * len, (0.05 + up * 0.45 * Math.sin(u * 2.4) * (1 - u * 0.4)) * s, 0);
      const w = (0.09 * Math.sin(u * Math.PI * 0.85) + 0.02) * s;
      const leaf = shadowed(new THREE.Mesh(new THREE.BoxGeometry(prev.distanceTo(p) + 0.01, 0.012 * s, w * 2), mats[(i + k) % 3]));
      leaf.position.copy(prev).add(p).multiplyScalar(0.5);
      leaf.rotation.z = Math.atan2(p.y - prev.y, p.x - prev.x);
      blade.add(leaf);
      prev = p;
    }
    g.add(blade);
  }
  return g;
}
