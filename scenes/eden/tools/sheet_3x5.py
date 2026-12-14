"""GPT stand+walk sheet (3 rows x 5 views on white) -> game sheet.

  python3 tools/sheet_3x5.py gpt.png out.png --height 55 [--head 1.0] [--soften 0.4]

Rows: 0 standing, 1 step A, 2 step B. Columns: front, front 3/4, side,
back 3/4, back (facing right). Every figure is cut out with
sprite_from_sheet.py, then all 15 are placed on one grid: feet on the frame
bottom, centred on the head so the body does not jitter between frames.
Colours are warmed a little to sit on the painted map.
"""
import argparse
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__))


def bands(mask, axis, min_gap):
    """Content runs along one axis, merging gaps shorter than min_gap."""
    on = mask.any(axis=axis)
    runs, start, gap = [], None, 0
    for i, v in enumerate(on):
        if v:
            if start is None:
                start = i
            gap = 0
            end = i
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                runs.append((start, end + 1)); start = None
    if start is not None:
        runs.append((start, end + 1))
    return runs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--rows', type=int, default=3)
    ap.add_argument('--height', type=int, default=55)
    ap.add_argument('--head', type=float, default=1.0, help='head enlarge factor (sprite_tweak)')
    ap.add_argument('--soften', type=float, default=0.4)
    ap.add_argument('--ink', type=int, default=60, help='sprite_from_sheet --ink (lower = thinner eyes/brows)')
    ap.add_argument('--inkfrac', type=float, default=0.3)
    ap.add_argument('--color', type=float, default=1.35)
    ap.add_argument('--bright', type=float, default=1.12)
    o = ap.parse_args()

    im = Image.open(o.src).convert('RGB')
    ink = np.asarray(im).min(2) < 230
    rows = bands(ink, 1, 12)
    assert len(rows) == o.rows, f'found {len(rows)} rows: {rows}'
    tmp = tempfile.mkdtemp()
    frames = []
    figs = []
    for r, (y0, y1) in enumerate(rows):
        cols = bands(ink[y0:y1], 0, 20)
        assert len(cols) == 5, f'row {r}: found {len(cols)} figures'
        figs.append([(x0, x1, *[y0 + v for v in bands(ink[y0:y1, x0:x1], 1, 30)[0]]) for x0, x1 in cols])
    # one scale for the whole sheet, set by the standing front figure
    k = o.height / (figs[0][0][3] - figs[0][0][2])
    for r, (y0, y1) in enumerate(rows):
        row = []
        for c, (x0, x1, fy0, fy1) in enumerate(figs[r]):
            p = os.path.join(tmp, f'{r}{c}.png')
            im.crop((max(0, x0 - 8), max(0, y0 - 8), x1 + 8, y1 + 8)).save(p)
            q = os.path.join(tmp, f'{r}{c}o.png')
            subprocess.run([sys.executable, os.path.join(HERE, 'sprite_from_sheet.py'), p, q,
                            '--frames', '1', '--height', str(round((fy1 - fy0) * k)), '--outline', 'none',
                            '--ink', str(o.ink), '--inkfrac', str(o.inkfrac), '--no-enclosed'], check=True, capture_output=True)
            f = Image.open(q).convert('RGBA')
            a = np.asarray(f)[:, :, 3]
            ys, xs = np.nonzero(a > 0)
            f = f.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
            top = np.asarray(f)[:12, :, 3].any(0).nonzero()[0]
            row.append((f, (top.min() + top.max() + 1) / 2))
        frames.append(row)
    # one scale for the whole sheet: the standing front figure sets it
    ref = frames[0][0][0].height
    H = max(f.height for row in frames for f, _ in row)
    half = max(max(hc, f.width - hc) for row in frames for f, hc in row)
    W = int(np.ceil(half * 2)) + 2
    sheet = Image.new('RGBA', (W * 5, H * o.rows))
    for r, row in enumerate(frames):
        for c, (f, hc) in enumerate(row):
            sheet.paste(f, (int(round(c * W + W / 2 - hc)), r * H + H - f.height), f)
    # --no-enclosed keeps eye whites, but also white gaps between arm and
    # body: clear near-white pixels below the head.
    px = np.array(sheet)
    for r in range(o.rows):
        band = px[r * H + int(H * 0.4):(r + 1) * H]
        band[(band[:, :, :3].min(2) > 215) & (band[:, :, 3] > 0), 3] = 0
    sheet = Image.fromarray(px)
    al = sheet.split()[3]
    rgb = ImageEnhance.Color(sheet.convert('RGB')).enhance(o.color)
    rgb = ImageEnhance.Brightness(rgb).enhance(o.bright).convert('RGBA')
    rgb.putalpha(al)
    rgb.save(o.out)
    if o.head != 1.0 or o.soften:
        subprocess.run([sys.executable, os.path.join(HERE, 'sprite_tweak.py'), o.out, o.out,
                        '--rows', str(o.rows), '--scale', str(o.head), '--soften', str(o.soften)], check=True)
    s = Image.open(o.out)
    print('frame', s.width // 5, s.height // o.rows, 'standing front height', ref)


if __name__ == '__main__':
    main()
