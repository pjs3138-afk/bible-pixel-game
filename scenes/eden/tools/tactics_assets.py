"""Tactics-look assets for ep1 (run from scenes/eden: python3 tools/tactics_assets.py).

Makes, next to the originals (nothing is overwritten):
  assets/maps/ep1-map-tactics.png      painted map, regraded: lower saturation, light from the
                                       upper left (left walls mid, right walls in a cool shadow),
                                       1/3 resolution chunky pixels, limited palette
  assets/sprites/*-outline.png         walk sheets with a 1px dark outline per frame
  assets/portraits/*-px.png            64px pixel portraits (shown x2-x3, pixelated)

Face masks (tools/tactics-masks/face-*.png) are the hidden 3D blocks of ep1 rendered from the
play camera at 1536x1024 with one light per face direction, so they line up with the painted map.
"""
import numpy as np
from PIL import Image, ImageFilter

DOWN = 3  # map art pixel = 3 source pixels


def regrade_map(src='assets/maps/ep1-map.png', out='assets/maps/ep1-map-tactics.png'):
    im = Image.open(src).convert('RGBA')
    W, H = im.size
    lw, lh = W // DOWN, H // DOWN
    lo = im.resize((lw, lh), Image.BOX)
    alpha = np.asarray(lo.getchannel('A')) > 110
    m = [np.asarray(Image.open(f'tools/tactics-masks/face-{n}.png').convert('L').resize((lw, lh), Image.NEAREST)) > 40
         for n in ('left', 'right', 'top')]
    L, R, T = m
    a = np.asarray(lo.convert('RGB')).astype(np.float32) / 255
    hsv = np.asarray(lo.convert('RGB').convert('HSV')).astype(np.float32)
    h = hsv[..., 0] * 360 / 255
    grass = (h > 45) & (h < 110)
    brick = (h > 8) & (h < 45)
    red = ((h < 10) | (h > 345)) & (hsv[..., 1] > 130) & (hsv[..., 2] > 90)  # fruit: keep it red
    lum = (a @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
    s = np.full(h.shape, 0.95, np.float32)
    s[grass] = 0.82
    s[brick] = 0.72
    s[red] = 1.1
    a = lum + (a - lum) * s[..., None]
    a[grass, 0] *= 0.92
    a[grass, 2] *= 1.04
    tint = np.ones_like(a)
    tint[T] = [1.06, 1.04, 0.97]
    tint[L & ~T] = [0.92, 0.88, 0.86]
    tint[R & ~T & ~L] = [0.56, 0.60, 0.74]
    a = np.clip(a * tint, 0, 1)
    a = a * a * (3 - 2 * a) * 0.35 + a * 0.65
    rgb = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    arr = np.asarray(rgb)
    pal = Image.fromarray(arr[alpha & ~red].reshape(1, -1, 3)).quantize(96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q = np.asarray(rgb.quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB')).copy()
    q[red] = arr[red]
    rgba = np.dstack([q, (alpha * 255).astype(np.uint8)])
    Image.fromarray(rgba, 'RGBA').resize((lw * DOWN, lh * DOWN), Image.NEAREST).crop((0, 0, W, H)).save(out)
    # keep the full size so the engine's camera frame still matches
    if (lw * DOWN, lh * DOWN) != (W, H):
        big = Image.new('RGBA', (W, H))
        big.paste(Image.open(out), (0, 0))
        big.save(out)


def outline_sheet(src, out, cols, rows, color=(28, 20, 16, 255)):
    im = Image.open(src).convert('RGBA')
    W, H = im.size
    cw, ch = W // cols, H // rows
    res = im.copy()
    for r in range(rows):
        for c in range(cols):
            box = (c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)
            cell = im.crop(box)
            a = cell.getchannel('A').point(lambda v: 255 if v > 127 else 0)
            ring = np.asarray(a.filter(ImageFilter.MaxFilter(3))) > 0
            ring &= ~(np.asarray(a) > 0)
            arr = np.asarray(cell).copy()
            arr[ring] = color
            res.paste(Image.fromarray(arr, 'RGBA'), box[:2])
    res.save(out)


def pixel_portrait(src, out, size=64, colors=40):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    s = min(w, h)
    im = im.crop(((w - s) // 2, 0, (w - s) // 2 + s, s)).resize((size, size), Image.BOX)
    im.quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB').save(out)


if __name__ == '__main__':
    regrade_map()
    outline_sheet('assets/sprites/eve-5walk.png', 'assets/sprites/eve-5walk-outline.png', 5, 3)
    outline_sheet('assets/sprites/adam-5walk.png', 'assets/sprites/adam-5walk-outline.png', 5, 3)
    outline_sheet('assets/sprites/serpent-2.png', 'assets/sprites/serpent-2-outline.png', 2, 1)
    for n in ('adam', 'eve', 'serpent'):
        pixel_portrait(f'assets/portraits/{n}.jpg', f'assets/portraits/{n}-px.png')
    print('ok')
