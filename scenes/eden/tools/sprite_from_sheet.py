"""Turn a GPT turnaround sheet (front / 3-4 / side / back on a flat background)
into a pixel sprite sheet.

usage: python3 sprite_from_sheet.py SRC.png OUT.png [--height 72] [--colors 20]
Writes OUT.png (frames side by side, transparent bg, 1px ink outline) and
OUT_x8.png for review.
"""
import sys, argparse
import numpy as np
from PIL import Image, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--height', type=int, default=72)
ap.add_argument('--colors', type=int, default=20)
ap.add_argument('--tol', type=int, default=38)
ap.add_argument('--frames', type=int, default=4)
ap.add_argument('--ink', type=int, default=80, help='luma below this counts as line art')
ap.add_argument('--palette', help='palette.js: snap the adaptive colours to its PALETTE_HEX')
ap.add_argument('--outline', default='soft', choices=['ink', 'soft', 'none'], help='ink: flat dark line; soft: darkened neighbour colour (sits better in a lit scene)')
ap.add_argument('--outline-color', help='flat outline colour as hex (overrides --outline), e.g. 3a3430')
ap.add_argument('--smooth', type=int, default=0, help='smooth the silhouette N times (3x3 majority) so the outline runs clean, without 1px spurs and notches')
ap.add_argument('--soft', type=float, default=1.0, help='soft outline: 1 = dark (default), higher = lighter, e.g. 1.6')
ap.add_argument('--no-enclosed', action='store_true', help='keep near-background pixels that the border fill did not reach (eye whites)')
ap.add_argument('--drop-shadow', action='store_true', help='remove baked grey ground shadows (low saturation mid-light pixels)')
ap.add_argument('--inkfrac', type=float, default=0.3)
a = ap.parse_args()

im = Image.open(a.src).convert('RGB')
px = np.asarray(im).astype(np.int16)
H, W, _ = px.shape

# background = colour of the border; flood-fill from every border pixel
border = np.concatenate([px[0], px[-1], px[:, 0], px[:, -1]])
bg = np.median(border, axis=0)
near = np.abs(px - bg).max(axis=2) < a.tol
bgmask = np.zeros((H, W), bool)
from collections import deque
q = deque()
for y in range(H):
    for x in (0, W - 1):
        if near[y, x] and not bgmask[y, x]: bgmask[y, x] = True; q.append((y, x))
for x in range(W):
    for y in (0, H - 1):
        if near[y, x] and not bgmask[y, x]: bgmask[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny, nx = y+dy, x+dx
        if 0 <= ny < H and 0 <= nx < W and near[ny, nx] and not bgmask[ny, nx]:
            bgmask[ny, nx] = True; q.append((ny, nx))
# enclosed gaps (between arm and body) are not reached by the fill: any
# pixel that is almost exactly the background colour is background too
if not a.no_enclosed:
    bgmask |= np.abs(px - bg).max(axis=2) < a.tol // 3
if a.drop_shadow:
    mx = px.max(axis=2); mn = px.min(axis=2)
    sat = (mx - mn) / np.maximum(mx, 1)
    shadow = (sat < 0.3) & (mx > 100)
    # only near the feet: eye whites and highlights higher up stay
    rows_fg = np.where((~bgmask).any(axis=1))[0]
    top_, bot_ = rows_fg.min(), rows_fg.max()
    shadow[: int(bot_ - (bot_ - top_) * 0.14)] = False
    bgmask |= shadow
fg = ~bgmask
# drop specks (labels, stray marks): erode+dilate
m = Image.fromarray((fg * 255).astype(np.uint8))
m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
# shave 2px off the edge to kill the light halo around limbs
m = m.filter(ImageFilter.MinFilter(5))
fg = np.asarray(m) > 127

# split into frames by empty column runs
cols = fg.sum(axis=0) > 0
runs, x = [], 0
while x < W:
    if cols[x]:
        s = x
        while x < W and cols[x]: x += 1
        runs.append((s, x))
    else:
        x += 1
runs = [r for r in runs if r[1] - r[0] > W * 0.04]
runs = sorted(runs, key=lambda r: r[1] - r[0], reverse=True)[:a.frames]
runs.sort()
rows = fg.sum(axis=1) > 0
y0 = int(np.argmax(rows)); y1 = H - int(np.argmax(rows[::-1]))
scale = a.height / (y1 - y0)

frames = []
for s, e in runs:
    rgba = np.dstack([px[y0:y1, s:e].astype(np.uint8), (fg[y0:y1, s:e] * 255).astype(np.uint8)])
    fr = Image.fromarray(rgba, 'RGBA')
    w = max(1, round((e - s) * scale))
    # premultiply-free downscale: colour by BOX over fg only
    col = fr.convert('RGB').resize((w, a.height), Image.BOX)
    # keep line art: where enough of a block is dark ink (eyes, brows, beard
    # strokes), use the ink colour instead of the washed-out average
    src = px[y0:y1, s:e].astype(np.float32)
    dark = (src @ np.array([.3, .59, .11], np.float32) < a.ink) & fg[y0:y1, s:e]
    dk = Image.fromarray((dark * 255).astype(np.uint8)).resize((w, a.height), Image.BOX)
    dsum = Image.fromarray((src * dark[..., None]).clip(0, 255).astype(np.uint8)).resize((w, a.height), Image.BOX)
    frac = np.asarray(dk).astype(np.float32) / 255
    inky = np.asarray(dsum).astype(np.float32) / np.maximum(frac[..., None], 1e-3)
    c = np.asarray(col).astype(np.float32)
    sel = frac > a.inkfrac
    c[sel] = inky[sel]
    col = Image.fromarray(c.clip(0, 255).astype(np.uint8))
    al = fr.getchannel('A').resize((w, a.height), Image.BOX)
    frames.append((col, al))

# one shared adaptive palette for all frames (opaque pixels only)
samples = np.concatenate([np.asarray(c).reshape(-1, 3)[np.asarray(al).reshape(-1) > 140] for c, al in frames])
strip = Image.fromarray(samples.reshape(1, -1, 3).astype(np.uint8))
pal_img = strip.quantize(a.colors, method=Image.Quantize.MEDIANCUT, kmeans=8)

if a.palette:
    import re
    txt = open(a.palette).read()
    body = txt[txt.index('PALETTE_HEX'):txt.index('];')]
    P = np.array([[int(h[i:i+2], 16) for i in (0, 2, 4)] for h in re.findall(r"'#([0-9a-fA-F]{6})'", body)], np.float32)
    pal = np.array(pal_img.getpalette()[:a.colors * 3], np.float32).reshape(-1, 3)
    # weighted RGB distance (green counts most), like the in-scene snap
    d = (((pal[:, None, :] - P[None]) * np.array([1, 1.15, .9])) ** 2).sum(-1)
    snapped = P[d.argmin(1)].astype(np.uint8)
    flat = snapped.reshape(-1).tolist() + [0] * (768 - snapped.size)
    pal_img.putpalette(flat)

pad = 2
fw = max(c.size[0] for c, _ in frames) + pad * 2
sheet = Image.new('RGBA', (fw * len(frames), a.height + pad * 2), (0, 0, 0, 0))
INK = np.array([46, 42, 37], np.uint8)
for i, (col, al) in enumerate(frames):
    q = col.quantize(palette=pal_img, dither=Image.Dither.NONE).convert('RGB')
    rgb = np.asarray(q).copy()
    alpha = np.asarray(al) > 140
    for _ in range(a.smooth):
        # 3x3 majority vote on the silhouette: shaves 1px spikes, fills 1px notches
        ap_ = np.pad(alpha, 1)
        votes = sum(ap_[1+dy:1+dy+alpha.shape[0], 1+dx:1+dx+alpha.shape[1]].astype(int) for dy in (-1,0,1) for dx in (-1,0,1))
        grown = (votes >= 5) & ~alpha
        alpha = votes >= 5
        if grown.any():
            # new pixels take the mean colour of their opaque neighbours
            rp = np.pad(rgb.astype(np.float32), ((1,1),(1,1),(0,0))); op = np.pad(~grown & (votes >= 0) & (np.asarray(al) > 140), 1)
            acc = np.zeros(rgb.shape, np.float32); cnt = np.zeros(alpha.shape, np.float32)
            for dy in (-1,0,1):
                for dx in (-1,0,1):
                    m_ = op[1+dy:1+dy+alpha.shape[0], 1+dx:1+dx+alpha.shape[1]]
                    acc += rp[1+dy:1+dy+alpha.shape[0], 1+dx:1+dx+alpha.shape[1]] * m_[..., None]; cnt += m_
            rgb[grown] = (acc[grown] / np.maximum(cnt[grown], 1)[:, None]).astype(np.uint8)
    # speckle cleanup: a pixel sharing its colour with none of its 8 neighbours (darks kept)
    # takes the most common neighbour colour (once)
    for _ in range(1):
        key = (rgb[:, :, 0].astype(np.int32) << 16) | (rgb[:, :, 1].astype(np.int32) << 8) | rgb[:, :, 2]
        key = np.where(alpha, key, -1)
        kp = np.pad(key, 1, constant_values=-1)
        h_, w_ = key.shape
        neigh = np.stack([kp[1+dy:1+dy+h_, 1+dx:1+dx+w_] for dy in (-1,0,1) for dx in (-1,0,1) if (dy, dx) != (0, 0)], -1)
        same = (neigh == key[:, :, None]).sum(-1)
        out = key.copy()
        for y, x in zip(*np.where((same < 1) & alpha & (rgb.sum(-1) > 200))):
            n = neigh[y, x]; n = n[n >= 0]
            if len(n):
                v, c = np.unique(n, return_counts=True); out[y, x] = v[np.argmax(c)]
        rgb = np.dstack([(out >> 16) & 255, (out >> 8) & 255, out & 255]).astype(np.uint8)
    h, w = alpha.shape
    canvas = np.zeros((h + pad*2, fw, 4), np.uint8)
    ox = (fw - w) // 2
    canvas[pad:pad+h, ox:ox+w, :3] = rgb
    canvas[pad:pad+h, ox:ox+w, 3] = alpha * 255
    a_ = canvas[:, :, 3] > 0
    ring = np.zeros_like(a_)
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ring |= np.roll(np.roll(a_, dy, 0), dx, 1)
    ring &= ~a_
    if a.outline_color:
        canvas[ring, :3] = [int(a.outline_color[i:i+2], 16) for i in (0, 2, 4)]; canvas[ring, 3] = 255
    elif a.outline == 'ink':
        canvas[ring, :3] = INK; canvas[ring, 3] = 255
    elif a.outline == 'soft':
        acc = np.zeros(canvas.shape[:2] + (3,), np.float32); cnt = np.zeros(canvas.shape[:2], np.float32)
        for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
            sh_a = np.roll(np.roll(a_, dy, 0), dx, 1); sh_c = np.roll(np.roll(canvas[:, :, :3], dy, 0), dx, 1).astype(np.float32)
            acc += sh_c * sh_a[..., None]; cnt += sh_a
        col = (acc / np.maximum(cnt, 1)[..., None] * np.array([0.42, 0.36, 0.32]) * a.soft).clip(0, 255)
        canvas[ring, :3] = col[ring].astype(np.uint8); canvas[ring, 3] = 255
    sheet.paste(Image.fromarray(canvas, 'RGBA'), (i * fw, 0))

sheet.save(a.out)
big = sheet.resize((sheet.size[0] * 8, sheet.size[1] * 8), Image.NEAREST)
bg2 = Image.new('RGBA', big.size, (120, 150, 90, 255)); bg2.alpha_composite(big)
bg2.convert('RGB').save(a.out.replace('.png', '_x8.png'))
print('frames', len(frames), 'frame size', fw, sheet.size[1])
