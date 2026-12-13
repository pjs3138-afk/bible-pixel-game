import * as THREE from 'three';
import { C } from '../core/palette.js';
import { grassTex, pathTex, dirtTex, cliffTex, soilTex, waterTex, fallTex } from '../core/textures.js';

/**
 * Terraced tile terrain in the manner of an isometric tactics map: a grid of
 * 1 m columns at integer height levels, stone cliff faces wherever a neighbour
 * is lower, grass lips on the cliff tops, and river tiles whose water steps
 * down the terraces as small falls. One merged geometry per material.
 *
 * levels[row][col]: integer level; types[row][col]: g grass, G light grass,
 * p cobble path, d dirt, w water. Row 0 is the back (-z), col 0 the left (-x).
 */
export function createTiles(look, { levels, types, size = 1, step = 0.35, base = -0.42, bedDrop = 0.3, waterDrop = 0.1, mats: matsOverride = {}, lipColor = C.grassDark, soilSplit = -0.12 }) {
  const rows = levels.length, cols = levels[0].length;
  const hx = (cols * size) / 2, hz = (rows * size) / 2;
  const isW = (r, c) => types[r]?.[c] === 'w';
  const top = (r, c) => levels[r][c] * step;
  // Ground surface (bed for water) at a tile; neighbour outside the slab = base.
  const ground = (r, c) => (r < 0 || c < 0 || r >= rows || c >= cols ? base : top(r, c) - (isW(r, c) ? bedDrop : 0));
  const surface = (r, c) => top(r, c) - waterDrop;

  const buckets = new Map();
  const bucket = (key) => {
    if (!buckets.has(key)) buckets.set(key, { pos: [], uv: [] });
    return buckets.get(key);
  };
  function quad(key, a, b, c2, d, uvs) {
    const B = bucket(key);
    for (const [p, uv] of [[a, uvs[0]], [b, uvs[1]], [c2, uvs[2]], [a, uvs[0]], [c2, uvs[2]], [d, uvs[3]]]) {
      B.pos.push(...p); B.uv.push(...uv);
    }
  }
  const x0 = (c) => -hx + c * size, z0 = (r) => -hz + r * size;
  const dirs = [[0, -1, 'n'], [1, 0, 'e'], [0, 1, 's'], [-1, 0, 'w']];
  const lips = [];
  const falls = [];

  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const t = types[r][c];
    const g = ground(r, c);
    const xa = x0(c), xb = xa + size, za = z0(r), zb = za + size;
    const topKey = t === 'w' ? 'bed' : t === 'p' ? 'path' : t === 'd' ? 'dirt' : t === 'G' ? 'grass1' : 'grass0';
    quad(topKey, [xa, g, za], [xa, g, zb], [xb, g, zb], [xb, g, za], [[0, 1], [0, 0], [1, 0], [1, 1]]);
    if (t === 'w') {
      const s = surface(r, c);
      quad('water', [xa, s, za], [xa, s, zb], [xb, s, zb], [xb, s, za], [[xa, -za], [xa, -zb], [xb, -zb], [xb, -za]]);
    }
    for (const [dc, dr, side] of dirs) {
      const nr = r + dr, nc = c + dc;
      const ng = ground(nr, nc);
      // Edge segment in world space, ordered so the face points outward.
      let p, q;
      if (side === 'n') { p = [xb, za]; q = [xa, za]; }
      if (side === 's') { p = [xa, zb]; q = [xb, zb]; }
      if (side === 'e') { p = [xb, zb]; q = [xb, za]; }
      if (side === 'w') { p = [xa, za]; q = [xa, zb]; }
      if (ng < g - 1e-4) {
        const outside = ng === base && (nr < 0 || nc < 0 || nr >= rows || nc >= cols);
        // Terrace step: stone. Slab edge: stone down to the lowest terrace, soil below.
        const split = outside ? Math.max(base, Math.min(g, soilSplit)) : ng;
        if (g > split + 1e-4) quad('cliff', [p[0], split, p[1]], [q[0], split, q[1]], [q[0], g, q[1]], [p[0], g, p[1]],
          [[0, split / step * 1], [1, split / step], [1, g / step], [0, g / step]]);
        if (outside && split > base + 1e-4) quad('soil', [p[0], base, p[1]], [q[0], base, q[1]], [q[0], split, q[1]], [p[0], split, p[1]],
          [[0, base / step], [1, base / step], [1, split / step], [0, split / step]]);
        if (t !== 'w' && t !== 'p' && !(isW(nr, nc) && ng > g - step * 0.5)) lips.push({ p, q, y: g, side });
      }
      // Water: a fall where the next water tile is lower; a water face at the slab edge.
      if (t === 'w') {
        const s = surface(r, c);
        const outside = nr < 0 || nc < 0 || nr >= rows || nc >= cols;
        if (isW(nr, nc) && surface(nr, nc) < s - 1e-4) {
          const s2 = surface(nr, nc);
          quad('fall', [p[0], s2, p[1]], [q[0], s2, q[1]], [q[0], s, q[1]], [p[0], s, p[1]], [[0, 0], [1, 0], [1, (s - s2) * 2], [0, (s - s2) * 2]]);
          falls.push({ x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, y: s2, side });
        }
        if (outside) quad('waterSide', [p[0], g, p[1]], [q[0], g, q[1]], [q[0], s, q[1]], [p[0], s, p[1]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }
    }
  }
  const bottom = [[-hx, base, -hz], [hx, base, -hz], [hx, base, hz], [-hx, base, hz]];
  quad('soil', ...bottom, [[0, 0], [1, 0], [1, 1], [0, 1]]);

  const mats = {
    grass0: look.mat(0xffffff, { map: grassTex(0) }),
    grass1: look.mat(0xffffff, { map: grassTex(1) }),
    path: look.mat(0xffffff, { map: pathTex() }),
    dirt: look.mat(0xffffff, { map: dirtTex() }),
    bed: look.mat(C.soilDark),
    cliff: look.mat(0xffffff, { map: cliffTex() }),
    soil: look.mat(0xffffff, { map: soilTex() }),
    water: look.mat(0xffffff, { map: waterTex(), roughness: 0.3, outline: false }),
    waterSide: look.mat(C.water, { outline: false }),
    fall: look.mat(0xffffff, { map: fallTex(), outline: false }),
    ...matsOverride,
  };
  const group = new THREE.Group();
  for (const [key, b] of buckets) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mats[key]);
    m.receiveShadow = true;
    m.castShadow = key !== 'water' && key !== 'fall' && key !== 'waterSide';
    group.add(m);
  }
  // Grass lips: a thin overhanging turf strip along each grass cliff top.
  const lipMat = look.mat(lipColor);
  for (const { p, q, y, side } of lips) {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), lipMat);
    const nx = side === 'e' ? 1 : side === 'w' ? -1 : 0, nz = side === 's' ? 1 : side === 'n' ? -1 : 0;
    lip.position.set((p[0] + q[0]) / 2 + nx * 0.015, y - 0.02, (p[1] + q[1]) / 2 + nz * 0.015);
    lip.rotation.y = side === 'e' || side === 'w' ? Math.PI / 2 : 0;
    lip.castShadow = true;
    group.add(lip);
  }
  const waterTexture = mats.water.map, fallTexture = mats.fall.map;
  function update(t) {
    waterTexture.offset.set((t * 0.06) % 1, 0);
    fallTexture.offset.set(0, (t * 0.9) % 1);
  }
  function height(x, z) {
    const c = Math.floor((x + hx) / size), r = Math.floor((z + hz) / size);
    if (r < 0 || c < 0 || r >= rows || c >= cols) return 0;
    return ground(r, c);
  }
  const center = (r, c) => ({ x: x0(c) + size / 2, z: z0(r) + size / 2, y: ground(r, c) });
  return { group, update, height, center, falls, hx, hz, size, step };
}
