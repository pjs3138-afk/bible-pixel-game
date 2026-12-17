"""Build a playable single-file episode: engine/base.html + episodes/<ep>/episode.js.

episode.js has two sections, "// OVERRIDE" and "// EPISODE"; "@@img:file@@"
tokens are replaced with data URIs of files in episodes/<ep>/assets.
Usage: python3 tools/build.py ep2-samson out.html "page title"
"""
import base64, mimetypes, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_fonts import font_css

root = pathlib.Path(__file__).resolve().parent.parent
ep, out, title = sys.argv[1], sys.argv[2], sys.argv[3]
# "folder" uses episode.js; "folder/name" uses name.js. A common.js beside it is prepended.
folder, _, name = ep.partition("/")
epdir = root / "episodes" / folder
src = (epdir / f"{name or 'episode'}.js").read_text(encoding="utf-8")
if (epdir / "common.js").exists():
    src = src.replace("// OVERRIDE", "// OVERRIDE\n" + (epdir / "common.js").read_text(encoding="utf-8"), 1)
override, episode = src.split("// EPISODE", 1)
override = override.replace("// OVERRIDE", "", 1)

def inline(m):
    f = epdir / "assets" / m.group(1)
    mime = mimetypes.guess_type(f.name)[0]
    return f"data:{mime};base64," + base64.b64encode(f.read_bytes()).decode()

def esc(js):
    js = re.sub(r"@@img:([^@]+)@@", inline, js)
    # keep the file ASCII like the original bundle
    return "".join(c if ord(c) < 128 else "\\u%04x" % ord(c) if ord(c) < 0x10000 else c for c in js)

base = (root / "engine" / "base.html").read_text(encoding="utf-8")


def decoded(t):
    return re.sub(r"\\u([0-9A-Fa-f]{4})", lambda m: chr(int(m.group(1), 16)), t)


text = decoded(base) + override + episode + title
base = base.replace("/*@@FONTS@@*/", font_css(text))
html = (base.replace("/*@@OVERRIDE@@*/", esc(override.strip()))
            .replace("/*@@EPISODE@@*/", esc(episode.strip()))
            .replace("@@TITLE@@", title))
pathlib.Path(out).write_text(html, encoding="utf-8")
print(out, len(html))
