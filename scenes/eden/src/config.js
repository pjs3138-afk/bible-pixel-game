export const SLAB = { hx: 6.0, hz: 4.0, thick: 0.42 };
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
