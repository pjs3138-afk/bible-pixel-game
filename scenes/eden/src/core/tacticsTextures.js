import * as THREE from 'three';

/**
 * Low-resolution textures in the manner of a 90s tactics map: big texels,
 * sandstone brickwork with dark mortar and lit top edges, olive turf with
 * camouflage blotches. Sampled nearest; the page upscales the whole render
 * with smoothing, which softens texel edges the way remasters do.
 * Placeholders until GPT-made texture tiles replace them.
 */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function tex(cv, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const hex = (h) => `#${h.toString(16).padStart(6, '0')}`;

/** Brickwork: 32 x 16 texels covering two tiles wide by two height steps (set repeat 0.5). */
export function brickTex(seed = 3) {
  const W = 32, H = 16, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), r = rng(seed);
  g.fillStyle = '#3a2716'; g.fillRect(0, 0, W, H); // mortar
  const tones = [0xc4955a, 0xb38550, 0xd4a868, 0xa87a48, 0xbd7a44, 0x9c7a50, 0xd0ac70, 0x8f8a5a];
  const rowH = [4, 3, 4, 2, 3];
  let y = 0;
  rowH.forEach((h, row) => {
    let x = row % 2 ? -2 : 0;
    while (x < W) {
      const w = 4 + Math.floor(r() * 5);
      const base = tones[Math.floor(r() * tones.length)];
      g.fillStyle = hex(base); g.fillRect(x, y, w - 1, h - 1);
      // lit top edge, shaded lower corner
      g.fillStyle = 'rgba(255,226,150,0.45)'; g.fillRect(x, y, w - 1, 1);
      g.fillStyle = 'rgba(40,24,10,0.35)'; g.fillRect(x + w - 2, y + 1, 1, h - 1);
      if (r() < 0.25) { g.fillStyle = 'rgba(70,90,40,0.55)'; g.fillRect(x + Math.floor(r() * (w - 1)), y + h - 2, 1, 1); } // moss
      x += w;
    }
    y += h;
  });
  return tex(cv, 0.5, 0.5);
}

/** Turf top: 16x16 texels per tile, olive with dark camouflage blotches and dry patches. */
export function turfTex(seed = 7, dry = 0.08) {
  const N = 16, cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const g = cv.getContext('2d'), r = rng(seed);
  g.fillStyle = '#5f7a34'; g.fillRect(0, 0, N, N);
  const blot = (color, count, size) => {
    for (let i = 0; i < count; i++) {
      const cx = r() * N, cy = r() * N, s = size * (0.6 + r() * 0.8);
      g.fillStyle = color;
      for (let y = -s; y <= s; y++) for (let x = -s; x <= s; x++) {
        if (x * x + y * y > s * s * (0.6 + r() * 0.6)) continue;
        g.fillRect(Math.floor((cx + x + N) % N), Math.floor((cy + y + N) % N), 1, 1);
      }
    }
  };
  blot('#3f5a26', 6, 2.2);
  blot('#2f4720', 4, 1.3);
  blot('#7a9040', 5, 1.2);
  if (dry > 0) blot('#9a8448', Math.round(dry * 18), 1.5);
  return tex(cv);
}

export function dryTex(seed = 11) { return turfTex(seed, 0.5); }
