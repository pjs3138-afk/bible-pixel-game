import * as THREE from 'three';
import { C } from './palette.js';
import { hash2 } from './geometry.js';

/**
 * Hand-placed-pixel textures painted on a canvas with a deterministic hash, so
 * tiles carry the stipple, blades, cobbles and bricks of a sprite tileset. All
 * colours are palette entries; NearestFilter keeps each texel a square pixel.
 */
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const cache = new Map();

function canvasTex(key, w, h, paint, repeat = true) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const px = (x, y, col) => { g.fillStyle = hex(col); g.fillRect(x, y, 1, 1); };
  const rect = (x, y, rw, rh, col) => { g.fillStyle = hex(col); g.fillRect(x, y, rw, rh); };
  paint({ g, px, rect, w, h, r: (x, y, s = 0) => hash2(x * 1.37 + s * 11.1, y * 2.11 + s * 5.3) });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
}

export function grassTex(variant = 0) {
  return canvasTex(`grass${variant}`, 32, 32, ({ px, rect, r, w, h }) => {
    const base = variant === 1 ? C.grassLight : C.grassMid;
    rect(0, 0, w, h, base);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = r(x, y, variant);
      if (v > 0.9) px(x, y, C.grassLight);
      else if (v > 0.82) px(x, y, variant === 1 ? C.sprout : C.grass);
      else if (v < 0.07) px(x, y, C.grassDark);
    }
    // Blades: a dark stroke with a lit tip.
    for (let i = 0; i < 18; i++) {
      const x = Math.floor(r(i, 3, variant + 7) * w), y = 2 + Math.floor(r(i, 9, variant + 7) * (h - 4));
      px(x, y, C.grassDark); px(x, y - 1, C.grass); px(x, y - 2, C.sprout);
    }
    // Rare flower pixels.
    for (let i = 0; i < 3; i++) {
      const x = Math.floor(r(i, 21, variant) * w), y = Math.floor(r(i, 33, variant) * h);
      px(x, y, [C.pinkPale, C.goldBright, C.wool][i]);
    }
    // Tile seam: a darker line on two edges so the grid reads like a tactics map.
    for (let i = 0; i < w; i++) { if (r(i, 0, 5) > 0.3) px(i, h - 1, C.grass); if (r(0, i, 6) > 0.3) px(w - 1, i, C.grass); }
  });
}

export function pathTex() {
  return canvasTex('path', 32, 32, ({ px, rect, r, w, h }) => {
    rect(0, 0, w, h, C.stone);
    // Cobbles on a jittered grid, each with a lit top-left and dark bottom-right edge.
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) {
      const ox = gx * 8 + (gy % 2) * 4, oy = gy * 8;
      const cw = 6 + Math.floor(r(gx, gy, 1) * 2), ch = 5 + Math.floor(r(gx, gy, 2) * 2);
      const col = r(gx, gy, 3) > 0.6 ? C.stonePale : r(gx, gy, 3) > 0.25 ? C.stoneLight : C.sandLight;
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const X = (ox + x) % w, Y = (oy + y) % h;
        let k = col;
        if (y === 0 || x === 0) k = 0xd8d2c2;
        if (y === ch - 1 || x === cw - 1) k = C.stoneDark;
        px(X, Y, k);
      }
    }
    for (let i = 0; i < 20; i++) px(Math.floor(r(i, 1, 9) * w), Math.floor(r(i, 2, 9) * h), C.grassMid);
  });
}

export function dirtTex() {
  return canvasTex('dirt', 32, 32, ({ px, rect, r, w, h }) => {
    rect(0, 0, w, h, C.barkLight);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = r(x, y, 4);
      if (v > 0.85) px(x, y, C.sand); else if (v < 0.1) px(x, y, C.bark);
    }
    for (let i = 0; i < 6; i++) { const x = Math.floor(r(i, 7, 4) * w), y = Math.floor(r(i, 8, 4) * h); px(x, y, C.stoneLight); px(x + 1, y, C.stone); }
  });
}

/** Cliff face: two brick courses per terrace step, mossy near the top course. */
export function cliffTex() {
  return canvasTex('cliff', 32, 16, ({ px, rect, r, w, h }) => {
    rect(0, 0, w, h, C.stoneDark);
    for (let row = 0; row < 2; row++) {
      const y0 = row * 8, off = row ? 5 : 0;
      let x = -off;
      let i = 0;
      while (x < w) {
        const bw = 7 + Math.floor(r(i, row, 2) * 5);
        const col = r(i, row, 3) > 0.55 ? C.stoneLight : C.stone;
        for (let y = 1; y < 7; y++) for (let xx = 1; xx < bw; xx++) {
          const X = ((x + xx) % w + w) % w;
          let k = col;
          if (y === 1) k = r(X, y, 4) > 0.3 ? C.stonePale : col;
          if (y === 6) k = C.stoneDark;
          if (r(X, y0 + y, 5) > 0.93) k = C.stoneDark;
          px(X, y0 + y, k);
        }
        x += bw; i++;
      }
    }
    for (let i = 0; i < 12; i++) px(Math.floor(r(i, 1, 8) * w), Math.floor(r(i, 2, 8) * 5), r(i, 3, 8) > 0.5 ? C.grassDark : C.leafMid);
  });
}

export function soilTex() {
  return canvasTex('soil', 32, 16, ({ px, rect, r, w, h }) => {
    rect(0, 0, w, h, C.soil);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = r(x, y, 12);
      if (v > 0.88) px(x, y, C.bark); else if (v < 0.08) px(x, y, C.soilDark);
    }
    for (let i = 0; i < 5; i++) { const x = Math.floor(r(i, 4, 12) * w), y = Math.floor(r(i, 5, 12) * h); px(x, y, C.stoneLight); }
  });
}

export function waterTex() {
  return canvasTex('water', 32, 32, ({ px, rect, r, w, h }) => {
    rect(0, 0, w, h, C.waterMid);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (r(x, y, 20) < 0.08) px(x, y, C.water);
    for (let i = 0; i < 7; i++) {
      const x = Math.floor(r(i, 1, 21) * w), y = Math.floor(r(i, 2, 21) * h), len = 3 + Math.floor(r(i, 3, 21) * 5);
      for (let k = 0; k < len; k++) px((x + k) % w, y, k === 0 || k === len - 1 ? C.waterLight : C.foam);
    }
  });
}

export function fallTex() {
  return canvasTex('fall', 16, 32, ({ px, rect, r, w, h }) => {
    rect(0, 0, w, h, C.waterLight);
    for (let x = 0; x < w; x++) {
      const k = r(x, 0, 30);
      for (let y = 0; y < h; y++) {
        const v = r(x, y, 31);
        if (k > 0.6 && v > 0.25) px(x, y, C.foam);
        else if (k < 0.25 && v > 0.4) px(x, y, C.waterMid);
      }
    }
  });
}
