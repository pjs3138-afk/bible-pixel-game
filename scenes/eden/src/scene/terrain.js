import * as THREE from 'three';
import { C } from '../core/palette.js';
import { clamp } from '../config.js';
import { hash2 } from '../core/geometry.js';

/**
 * Ground as a height field over the slab, with a river channel carved along a
 * spline, and a skirt down each edge so the cut-out shows soil strata and the
 * channel's cross-section where the river leaves the slab.
 */
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function makeRiver(points, width = 0.7, depth = 0.3) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const samples = curve.getSpacedPoints(160);
  function dist(x, z) {
    let best = 1e9;
    for (let i = 0; i < samples.length - 1; i++) {
      const a = samples[i], b = samples[i + 1];
      const abx = b.x - a.x, abz = b.z - a.z;
      const t = clamp(((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz), 0, 1);
      const dx = x - (a.x + abx * t), dz = z - (a.z + abz * t);
      best = Math.min(best, dx * dx + dz * dz);
    }
    return Math.sqrt(best);
  }
  return { curve, samples, width, depth, dist };
}

export function createTerrain(look, slab, rivers, opts = {}) {
  const { hx, hz, thick } = slab;
  const waterY = opts.waterY ?? -0.13;
  const bump = opts.bump ?? ((x, z) => 0.05 * Math.sin(x * 0.9 + 1.3) * Math.cos(z * 1.1 - 0.4) + 0.03 * Math.sin(x * 2.3 + z * 1.7));
  function height(x, z) {
    let h = bump(x, z);
    let cut = 0;
    for (const r of rivers) {
      const d = r.dist(x, z);
      cut = Math.max(cut, sm(r.width * 0.5 + 0.25, r.width * 0.5 - 0.05, d) * r.depth);
    }
    return h * (1 - cut / 0.3) - cut;
  }
  const segX = Math.round(hx * 2 * 16), segZ = Math.round(hz * 2 * 16);
  const geo = new THREE.PlaneGeometry(hx * 2, hz * 2, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const cols = new Float32Array(p.count * 3);
  const grassA = new THREE.Color(C.grass), grassB = new THREE.Color(C.grassMid), grassC = new THREE.Color(C.grassLight);
  const dark = new THREE.Color(C.grassDark);
  const bank = new THREE.Color(C.sand), bed = new THREE.Color(C.soil);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const y = height(x, z);
    p.setY(i, y);
    let near = 9;
    for (const r of rivers) near = Math.min(near, r.dist(x, z) - r.width * 0.5);
    // Grass in broad patches; bank sand where the ground drops; dark bed below water.
    const patch = 0.5 + 0.5 * Math.sin(x * 0.7 + Math.sin(z * 0.9) * 1.6) * Math.cos(z * 0.6 - x * 0.2);
    c.copy(grassA).lerp(patch > 0.62 ? grassC : grassB, patch > 0.62 ? 0.7 : patch);
    // Stipple: per-vertex speckle in neighbouring greens, like hand-placed pixels.
    const h = hash2(x * 13.1, z * 7.7);
    if (h > 0.86) c.lerp(grassC, 0.8);
    else if (h < 0.12) c.lerp(dark, 0.55);
    if (near < 0.3) c.lerp(bank, sm(0.3, 0.12, near));
    if (y < waterY - 0.02) c.copy(bed);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const group = new THREE.Group();
  const ground = new THREE.Mesh(geo, look.mat(0xffffff, { vertexColors: true }));
  ground.receiveShadow = true;
  group.add(ground);

  // Edge skirt: terrain edge down to the slab bottom, in two soil bands.
  const skirtMat = look.mat(C.soil, { outline: true });
  const topsoil = look.mat(C.bark);
  const waterSide = look.mat(C.water, { outline: false });
  const edges = [
    [[-hx, -hz], [hx, -hz]], [[hx, -hz], [hx, hz]], [[hx, hz], [-hx, hz]], [[-hx, hz], [-hx, -hz]],
  ];
  for (const [[x0, z0], [x1, z1]] of edges) {
    const n = 120;
    const pos = [], pos2 = [], pos3 = [];
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n;
      const ax = x0 + (x1 - x0) * a, az = z0 + (z1 - z0) * a;
      const bx = x0 + (x1 - x0) * b, bz = z0 + (z1 - z0) * b;
      const ay = height(ax, az), by = height(bx, bz);
      const am = ay - 0.09, bm = by - 0.09;
      // top soil band
      pos2.push(ax, ay, az, bx, by, bz, bx, bm, bz, ax, ay, az, bx, bm, bz, ax, am, az);
      if (ay < waterY || by < waterY) {
        const ty = waterY, ay2 = Math.min(ay, waterY), by2 = Math.min(by, waterY);
        pos3.push(ax, ty, az, bx, ty, bz, bx, by2, bz, ax, ty, az, bx, by2, bz, ax, ay2, az);
      }
      pos.push(ax, am, az, bx, bm, bz, bx, -thick, bz, ax, am, az, bx, -thick, bz, ax, -thick, az);
    }
    for (const [arr, m] of [[pos, skirtMat], [pos2, topsoil], [pos3, waterSide]]) {
      if (!arr.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      g.computeVertexNormals();
      // Faces must point outward; flip if the normal points inward.
      const nrm = g.attributes.normal;
      const out = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2).normalize();
      if (nrm.getX(0) * out.x + nrm.getZ(0) * out.z < 0) {
        for (let i = 0; i < arr.length; i += 9) {
          for (let k = 0; k < 3; k++) { const t = arr[i + 3 + k]; arr[i + 3 + k] = arr[i + 6 + k]; arr[i + 6 + k] = t; }
        }
        g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
        g.computeVertexNormals();
      }
      const mesh = new THREE.Mesh(g, m);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  const bottom = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, hz * 2), skirtMat);
  bottom.rotation.x = Math.PI / 2;
  bottom.position.y = -thick;
  group.add(bottom);

  // Water: one sheet at waterY across the slab; the ground hides it except in channels.
  const wgeo = new THREE.PlaneGeometry(hx * 2 - 0.002, hz * 2 - 0.002, 1, 1);
  wgeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wgeo, look.mat(C.waterMid, { roughness: 0.25, outline: false }));
  water.position.y = waterY;
  water.receiveShadow = true;
  group.add(water);
  // Water face on the skirt where a channel meets the edge.
  return { group, height, waterY, ground, water };
}

/**
 * Current streaks: short pale dashes that drift down each river. Pure function
 * of t: each dash's arc position is (offset + t * speed) mod 1.
 */
export function createRipples(look, rivers, waterY, opts = {}) {
  const group = new THREE.Group();
  const mat = look.mat(C.foam, { outline: false, roughness: 0.3 });
  const geo = new THREE.BoxGeometry(0.26, 0.004, 0.035);
  const dashes = [];
  rivers.forEach((r, ri) => {
    const n = opts.perRiver ?? 26;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = 2;
      group.add(m);
      const lane = ((i * 0.618) % 1 - 0.5) * r.width * 0.6;
      dashes.push({ m, r, off: (i / n + ri * 0.13) % 1, lane, len: 0.6 + ((i * 0.37) % 1) * 0.8 });
    }
  });
  const tan = new THREE.Vector3(), pt = new THREE.Vector3();
  function update(t) {
    for (const d of dashes) {
      const u = (d.off + t * (opts.speed ?? 0.018)) % 1;
      d.r.curve.getPointAt(u, pt);
      d.r.curve.getTangentAt(u, tan);
      d.m.position.set(pt.x - tan.z * d.lane, waterY + 0.006, pt.z + tan.x * d.lane);
      d.m.rotation.y = Math.atan2(-tan.z, tan.x);
      d.m.scale.x = d.len * (0.4 + 0.6 * Math.sin(u * Math.PI * 9 + d.off * 20) ** 2);
    }
  }
  update(0);
  return { group, update };
}
