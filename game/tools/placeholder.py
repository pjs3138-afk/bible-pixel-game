"""Temporary stand-in art until the GPT images arrive.

sheet: recolour an ep1 sprite sheet (the green fig leaves become cloth of another hue).
face:  a plain portrait card with the character's name.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def sheet(src, dst, rgb, hair=None, skin=1.0):
    im = np.array(Image.open(src).convert("RGBA")).astype(np.int16)
    r, g, b, a = im[..., 0], im[..., 1], im[..., 2], im[..., 3]
    hsv = np.array(Image.open(src).convert("RGB").convert("HSV")).astype(np.int16)
    hue = hsv[..., 0] * 360 / 255
    leaf = (hue > 40) & (hue < 130) & (hsv[..., 1] > 60) & (a > 0)
    lum = (0.3 * r + 0.59 * g + 0.11 * b) / 110.0
    for i, c in enumerate(rgb):
        im[..., i] = np.where(leaf, np.clip(c * lum, 0, 255), im[..., i])
    if hair is not None:  # darken / tint brown hair-ish pixels
        hairy = (~leaf) & (r > g + 25) & (g > b) & (r < 170) & (a > 0)
        for i, c in enumerate(hair):
            im[..., i] = np.where(hairy, np.clip(c * lum * 1.6, 0, 255), im[..., i])
    Image.fromarray(im.astype(np.uint8)).save(dst)


def face(dst, name, font, rgb):
    im = Image.new("RGB", (360, 360), (58, 52, 48))
    d = ImageDraw.Draw(im)
    d.ellipse((90, 50, 270, 230), fill=tuple(int(c * 0.8) for c in rgb))
    d.rectangle((60, 220, 300, 360), fill=tuple(int(c * 0.6) for c in rgb))
    f = ImageFont.truetype(font, 44)
    w = d.textlength(name, font=f)
    d.text(((360 - w) / 2, 112), name, font=f, fill=(240, 232, 210))
    f2 = ImageFont.truetype(font, 26)
    w = d.textlength("임시 그림", font=f2)
    d.text(((360 - w) / 2, 300), "임시 그림", font=f2, fill=(230, 220, 200))
    im.save(dst, quality=90)


if __name__ == "__main__":
    kind = sys.argv[1]
    if kind == "sheet":
        src, dst, col = sys.argv[2:5]
        hair = tuple(int(x) for x in sys.argv[5].split(",")) if len(sys.argv) > 5 else None
        sheet(src, dst, tuple(int(x) for x in col.split(",")), hair)
    else:
        dst, name, font, col = sys.argv[2:6]
        face(dst, name, font, tuple(int(x) for x in col.split(",")))
