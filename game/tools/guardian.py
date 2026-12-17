"""Draw the guardian (an unseen helper shown as a small light) as a 3x5 sprite sheet and a portrait.

The guardian is drawn in code, not by GPT: a pale gold light with a soft halo
and a few sparkles, bobbing a little between rows so it seems to drift.
"""
import math, sys
from PIL import Image, ImageDraw, ImageFilter

W, H = 65, 110
out_sheet, out_face = sys.argv[1], sys.argv[2]
sheet = Image.new("RGBA", (W * 5, H * 3), (0, 0, 0, 0))
for row in range(3):
    for col in range(5):
        cell = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(cell)
        cy = 62 - [0, 3, -2][row]
        cx = W // 2
        for r, a in ((15, 50), (12, 90), (9, 150)):
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 226, 150, a))
        d.ellipse((cx - 6, cy - 6, cx + 6, cy + 6), fill=(255, 244, 205, 255))
        d.ellipse((cx - 3, cy - 4, cx + 1, cy), fill=(255, 255, 245, 255))
        for k in range(4):
            ang = (k * 90 + col * 25 + row * 40) * math.pi / 180
            sx, sy = cx + int(19 * math.cos(ang)), cy + int(15 * math.sin(ang))
            d.rectangle((sx, sy - 1, sx, sy + 1), fill=(255, 240, 190, 230))
            d.rectangle((sx - 1, sy, sx + 1, sy), fill=(255, 240, 190, 230))
        sheet.paste(cell, (col * W, row * H))
sheet.save(out_sheet)

face = Image.new("RGB", (360, 360), (40, 38, 46))
glow = Image.new("RGBA", (360, 360), (0, 0, 0, 0))
g = ImageDraw.Draw(glow)
for r, a in ((120, 40), (90, 70), (60, 120), (36, 220)):
    g.ellipse((180 - r, 180 - r, 180 + r, 180 + r), fill=(255, 226, 150, a))
glow = glow.filter(ImageFilter.GaussianBlur(14))
face.paste(glow, (0, 0), glow)
ImageDraw.Draw(face).ellipse((156, 156, 204, 204), fill=(255, 246, 214))
face.save(out_face, quality=90)
