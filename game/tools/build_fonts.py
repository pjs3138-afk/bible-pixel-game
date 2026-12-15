"""Embed Galmuri11/9 and Nanum Myeongjo 800 (as G11, G9, Batang) subset to the text a page uses."""
import base64, io, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent


def font_css(text):
    """Embed Galmuri11/9 and Nanum Myeongjo 800 subsets that cover `text`."""
    import io
    from fontTools import subset
    from fontTools.ttLib import TTFont
    chars = set(text) | set(chr(c) for c in range(32, 127)) | set("·—…▶▼◀▲△▽○●")
    css = []
    for fam, f in (("G11", "Galmuri11.woff2"), ("G9", "Galmuri9.woff2")):
        font = TTFont(root / "fonts" / f)
        sub = subset.Subsetter(subset.Options())
        sub.populate(unicodes=[ord(c) for c in chars])
        sub.subset(font)
        font.flavor = "woff2"
        buf = io.BytesIO(); font.save(buf)
        css.append("@font-face{font-family:%s;src:url(data:font/woff2;base64,%s) format('woff2');font-display:block}"
                   % (fam, base64.b64encode(buf.getvalue()).decode()))
    # Nanum Myeongjo: keep the fontsource slices whose unicode-range touches the text
    nm = root / "fonts" / "nanum-myeongjo-800"
    for m in re.finditer(r"src: url\(./files/([^)]+\.woff2)\).*?unicode-range: ([^;]+);", (nm / "800.css").read_text(), re.S):
        ranges = []
        for part in m.group(2).split(","):
            a, _, b = part.strip()[2:].partition("-")
            ranges.append((int(a, 16), int(b or a, 16)))
        if any(lo <= ord(c) <= hi for c in chars for lo, hi in ranges):
            css.append("@font-face{font-family:Batang;src:url(data:font/woff2;base64,%s) format('woff2');font-display:block;unicode-range:%s}"
                       % (base64.b64encode((nm / m.group(1)).read_bytes()).decode(), m.group(2)))
    return "".join(css)
