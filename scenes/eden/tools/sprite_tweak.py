"""Post-process a finished sprite sheet: enlarge heads and soften the outline.

  python3 tools/sprite_tweak.py in.png out.png --cols 5 --rows 3 --head 0.4 --scale 1.18 --soften 0.5

--head   top fraction of each figure treated as head (hair included)
--scale  how much to enlarge that part (nearest neighbour, stays pixel art);
         the head grows upward from the neck so the feet never move
--soften 0..1: outline pixels are blended this much toward the colour just
         inside them, so the dark line reads lighter and softer
Frames keep their size; the sheet gets taller rows if a head needs room.
"""
import argparse
import numpy as np
from PIL import Image


def soften(f, k):
    a = np.array(f).astype(float)
    al = a[:, :, 3] > 0
    h, w = al.shape
    pad = np.pad(al, 1)
    edge = al & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    out = a.copy()
    for y, x in zip(*np.nonzero(edge)):
        acc, n = np.zeros(3), 0
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and al[yy, xx] and not edge[yy, xx]:
                acc += a[yy, xx, :3]; n += 1
        if n:
            inner = acc / n
            if inner.mean() > a[y, x, :3].mean():  # only lighten dark line pixels
                out[y, x, :3] = a[y, x, :3] * (1 - k) + inner * k
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def big_head(f, frac, s):
    a = np.array(f)[:, :, 3]
    ys = np.nonzero(a.any(1))[0]
    top, bot = ys.min(), ys.max() + 1
    cut = top + int(round((bot - top) * frac))
    head = f.crop((0, top, f.width, cut))
    nh = head.resize((round(head.width * s), round(head.height * s)), Image.NEAREST)
    # centre the enlarged head on the old head's centre column
    hx = np.nonzero(np.array(head)[:, :, 3].any(0))[0]
    cx = (hx.min() + hx.max() + 1) / 2
    grow = nh.height - head.height
    out = Image.new('RGBA', (f.width, f.height + grow))
    body = f.crop((0, cut, f.width, f.height))
    out.paste(body, (0, cut + grow), body)
    x = round(cx - cx * s)
    out.paste(nh, (x, top), nh)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--cols', type=int, default=5); ap.add_argument('--rows', type=int, default=1)
    ap.add_argument('--head', type=float, default=0.4); ap.add_argument('--scale', type=float, default=1.0)
    ap.add_argument('--soften', type=float, default=0.0)
    o = ap.parse_args()
    s = Image.open(o.src).convert('RGBA')
    fw, fh = s.width // o.cols, s.height // o.rows
    frames = []
    for r in range(o.rows):
        for c in range(o.cols):
            f = s.crop((c * fw, r * fh, (c + 1) * fw, (r + 1) * fh))
            if o.scale != 1.0:
                f = big_head(f, o.head, o.scale)
            if o.soften:
                f = soften(f, o.soften)
            frames.append(f)
    nh = max(f.height for f in frames)
    sheet = Image.new('RGBA', (fw * o.cols, nh * o.rows))
    for i, f in enumerate(frames):
        r, c = divmod(i, o.cols)
        sheet.paste(f, (c * fw, r * nh + nh - f.height), f)
    sheet.save(o.out)
    print('frame', fw, nh)


if __name__ == '__main__':
    main()
