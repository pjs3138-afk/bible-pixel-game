/**
 * Ambient effects drawn over the painted map (JS asked to see them, 2026-12-15).
 * The map picture is never changed: two transparent canvases lie exactly on top of it,
 * one canvas pixel per map dot (2 x 2 picture pixels), shown pixelated, under the windows.
 *  - water: the picture's own water pixels (teal) get twinkling glints and slow ripple bands
 *  - rays:  soft sunlight shafts from the upper left (the map's light), slowly swaying,
 *           only where the board is (the picture's alpha), never on the empty background
 * Switch off with ?fx=0, per effect with ?fx=water or ?fx=rays, or press F in the game.
 */
export function ambientFx(api, { water = true, rays = true, dot = 2 } = {}) {
  const q = new URLSearchParams(location.search).get('fx');
  if (q === '0') water = rays = false;
  else if (q === 'water') rays = false;
  else if (q === 'rays') water = false;
  const back = document.querySelector('.backdrop');
  if (!back || !(water || rays)) return { frame() {} };

  const layer = (cls) => {
    const cv = document.createElement('canvas');
    cv.className = `fx-layer ${cls}`;
    Object.assign(cv.style, { position: 'fixed', zIndex: 1, pointerEvents: 'none', imageRendering: 'pixelated' });
    back.after(cv);
    return cv;
  };
  const layers = [];
  let W = 0, H = 0, alphaMask = null, waterPx = [], ready = false;

  // read the picture once: board alpha and water pixels, at one value per map dot
  const img = new Image();
  img.src = back.src;
  img.decode().then(() => {
    W = Math.round(img.naturalWidth / dot); H = Math.round(img.naturalHeight / dot);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    // board mask as an image (destination-in keeps rays on the board only)
    const m = g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3];
      m.data[i * 4 + 3] = a;
      // water: green clearly above red (grass and soil are warmer) with a lot of blue (leaves have little)
      if (a > 128 && gg > r + 8 && b > 0.72 * gg && gg < 170) waterPx.push(i);
    }
    g.clearRect(0, 0, W, H); g.putImageData(m, 0, 0);
    alphaMask = c;
    for (const l of layers) { l.cv.width = W; l.cv.height = H; }
    ready = true;
  });

  if (water) {
    const cv = layer('fx-water');
    const g = cv.getContext('2d');
    let last = -1, seeds = null;
    layers.push({ cv, frame(t) {
      if (t - last < 1 / 12) return;
      last = t;
      if (!seeds) {
        // each water dot gets a fixed random phase and speed
        seeds = new Float32Array(waterPx.length * 2);
        for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
      }
      const im = g.createImageData(W, H), o = im.data;
      for (let k = 0; k < waterPx.length; k++) {
        const i = waterPx[k], x = i % W, y = (i / W) | 0;
        let a = 0;
        // ripple bands: slow diagonal swell across the surface, thin bright crests
        const s = Math.sin((x * 0.55 + y * 1.1) * 0.5 - t * 1.6 + Math.sin(x * 0.07 + t * 0.4) * 2);
        if (s > 0.96) a += 50;
        // glints: a few dots flash for a moment
        const ph = (t * (0.3 + 0.5 * seeds[k * 2 + 1]) + seeds[k * 2] * 10) % 1;
        if (seeds[k * 2] > 0.9 && ph < 0.12) a += 220 * (1 - ph / 0.12);
        if (!a) continue;
        o[i * 4] = 225; o[i * 4 + 1] = 245; o[i * 4 + 2] = 255; o[i * 4 + 3] = Math.min(255, a);
      }
      g.putImageData(im, 0, 0);
    } });
  }

  if (rays) {
    const cv = layer('fx-rays');
    const g = cv.getContext('2d');
    const beams = [
      { x: 0.20, w: 0.07, a: 0.32, s: 0.13 }, { x: 0.34, w: 0.04, a: 0.24, s: 0.17 },
      { x: 0.48, w: 0.09, a: 0.30, s: 0.09 }, { x: 0.63, w: 0.05, a: 0.22, s: 0.15 },
      { x: 0.76, w: 0.06, a: 0.26, s: 0.11 },
    ];
    let last = -1;
    layers.push({ cv, frame(t) {
      if (t - last < 1 / 12) return; // a slow sway needs few frames
      last = t;
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, W, H);
      for (const [i, b] of beams.entries()) {
        const sway = Math.sin(t * b.s + i * 1.7) * 0.03;
        const breathe = 0.6 + 0.4 * Math.sin(t * b.s * 1.7 + i * 2.3);
        const x = (b.x + sway) * W, w = b.w * W, len = H * 1.4;
        g.save();
        g.translate(x, -H * 0.05); g.rotate(-0.6); // from the upper left toward the lower right
        const grad = g.createLinearGradient(0, 0, 0, len);
        grad.addColorStop(0, `rgba(255,230,165,${b.a * breathe})`);
        grad.addColorStop(0.6, `rgba(255,215,140,${b.a * breathe * 0.5})`);
        grad.addColorStop(1, 'rgba(255,200,120,0)');
        g.fillStyle = grad;
        g.beginPath(); g.moveTo(-w * 0.35, 0); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.7, len); g.lineTo(-w * 0.7, len); g.closePath(); g.fill();
        g.restore();
      }
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(alphaMask, 0, 0);
    } });
    cv.style.mixBlendMode = 'screen';
  }

  let on = true;
  addEventListener('keydown', (e) => {
    if (e.key !== 'f' && e.key !== 'F') return;
    on = !on;
    for (const l of layers) l.cv.style.display = on ? '' : 'none';
  });
  return {
    frame(t) {
      if (!ready || !on) return;
      const s = back.style; // follow the picture's on-screen rectangle (engine resize())
      for (const l of layers) {
        const cs = l.cv.style;
        if (cs.left !== s.left || cs.top !== s.top || cs.width !== s.width || cs.height !== s.height) Object.assign(cs, { left: s.left, top: s.top, width: s.width, height: s.height });
        l.frame(t);
      }
    },
  };
}
