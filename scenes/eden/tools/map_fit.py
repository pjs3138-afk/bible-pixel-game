"""Fit a GPT-painted map onto the layout guide frame and clean its pixels.

  python3 tools/map_fit.py gpt.png guide.png out.png [--down 2] [--colors 96] [--sat 1.0] [--bright 1.0]

GPT repaints the ?guide=1 render but rarely keeps its exact framing. The board
is found in both images (everything that is not background), and the GPT map
is scaled uniformly and moved so the board's left and right corners land on
the guide's (left/right extreme x, right corner y). Then the background
becomes transparent, colours are calmed a little, and the picture is snapped
to a grid of DOWN x DOWN pixel dots with a limited palette, shown with
NEAREST so each dot stays a hard square.
"""
import argparse
from collections import deque

import numpy as np
from PIL import Image


def board(mask):
    ys, xs = np.nonzero(mask)
    L, R = xs.min(), xs.max()
    ry = np.nonzero(mask[:, R - 2])[0]
    return L, R, (ry.min() + ry.max()) / 2


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('guide'); ap.add_argument('out')
    ap.add_argument('--down', type=int, default=3)
    ap.add_argument('--colors', type=int, default=96)
    ap.add_argument('--sat', type=float, default=1.0)
    ap.add_argument('--bright', type=float, default=1.0)
    ap.add_argument('--tol', type=int, default=28, help='distance from the background colour that counts as board (fitting)')
    ap.add_argument('--bgtol', type=int, default=7, help='distance from the background colour that is cut out (only where connected to the border)')
    o = ap.parse_args()

    src = Image.open(o.src).convert('RGB')
    gd = np.asarray(Image.open(o.guide).convert('RGB')).astype(int)
    gL, gR, gRy = board(gd.min(2) < 240)
    a = np.asarray(src).astype(int)
    bg = np.median(a[:24, :24].reshape(-1, 3), 0)
    sL, sR, sRy = board(np.abs(a - bg).max(2) > o.tol)
    k = (gR - gL) / (sR - sL)
    tx, ty = gL - k * sL, gRy - k * sRy
    W, H = src.size
    sm = src.resize((round(W * k), round(H * k)), Image.LANCZOS)
    fit = Image.new('RGB', (W, H), tuple(int(v) for v in bg))
    fit.paste(sm, (round(tx), round(ty)))
    print(f'scale {k:.4f} offset {tx:.1f},{ty:.1f}')

    lw, lh = W // o.down, H // o.down
    lo = fit.resize((lw, lh), Image.BOX)
    arr = np.asarray(lo).astype(np.float32) / 255
    # background = near-bg pixels connected to the image border (dark shadow inside the board stays)
    near = np.abs(arr * 255 - bg).max(2) <= o.bgtol
    outside = np.zeros_like(near)
    todo = deque((y, x) for y in (0, lh - 1) for x in (0, lw - 1))
    while todo:
        y, x = todo.pop()
        if 0 <= y < lh and 0 <= x < lw and near[y, x] and not outside[y, x]:
            outside[y, x] = True
            todo.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    alpha = ~outside
    lum = (arr @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
    arr = np.clip(lum + (arr - lum) * o.sat, 0, 1)
    arr = np.clip(arr * o.bright, 0, 1)
    rgb = Image.fromarray((arr * 255).astype(np.uint8))
    hsv = np.asarray(rgb.convert('HSV')).astype(int)
    h = hsv[..., 0] * 360 / 255
    red = ((h < 14) | (h > 340)) & (hsv[..., 1] > 110) & (hsv[..., 2] > 70)  # fruit: kept out of the palette
    pal = Image.fromarray(np.asarray(rgb)[alpha & ~red].reshape(1, -1, 3)).quantize(o.colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q = np.asarray(rgb.quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB')).copy()
    q[red] = np.asarray(rgb)[red]
    rgba = np.dstack([q, (alpha * 255).astype(np.uint8)])
    out = Image.new('RGBA', (W, H))
    out.paste(Image.fromarray(rgba, 'RGBA').resize((lw * o.down, lh * o.down), Image.NEAREST), (0, 0))
    out.save(o.out)


if __name__ == '__main__':
    main()
