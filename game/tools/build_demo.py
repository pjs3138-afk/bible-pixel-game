"""Build the three-episode demo: one page per episode plus a menu page.

Usage: python3 tools/build_demo.py OUTDIR
"""
import pathlib, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)

EPISODES = [
    # file, folder, page title, book, scene title, line, art status
    ("ep1.html", "ep1-eden", "에덴동산 · 뱀의 질문", "창세기 3:1-4", "뱀의 질문",
     "하와가 동산 중앙의 나무 곁에서 뱀의 질문을 받아요.", ""),
    ("ep2-1.html", "ep2-samson/act1", "삼손 1막 · 레히의 턱뼈", "사사기 15-16장", "삼손, 힘의 근원",
     "1막 턱뼈(관람) · 2막 들릴라(관람) · 3막 다곤 신전(플레이). 강했다가 무너지고, 기도로 돌아오는 삼손을 수호자가 되어 지켜봐요.", "임시 그림"),
    ("ep3.html", "ep3-sea", "갈릴리 바다 · 물 위로 오라", "마태복음 14:22-33", "물 위로 오라",
     "베드로가 물 위를 걸어 예수님께 가다가 바람을 보고 무서워해요.", "임시 그림"),
]
EXTRA = [("ep2-2.html", "ep2-samson/act2", "삼손 2막 · 들릴라의 집"), ("ep2-3.html", "ep2-samson/act3", "삼손 3막 · 다곤의 신전")]
for f, ep, title, *_ in EPISODES + [(a, b, c) for a, b, c in EXTRA]:
    subprocess.run([sys.executable, str(root / "tools" / "build.py"), ep, str(out / f), title], check=True)
    html = (out / f).read_text(encoding="utf-8")
    (out / f).write_text(html.replace("<style>", '<script>globalThis.__menuHref="index.html"</script><style>', 1), encoding="utf-8")

cards = []
for i, (f, ep, title, ref, name, line, status) in enumerate(EPISODES, 1):
    badge = f'<span class="badge">{status}</span>' if status else ""
    cards.append(f'''<a class="card" href="{f}"><div class="no">EPISODE {i}</div>
<div class="ref">{ref}</div><div class="name">{name}{badge}</div><p>{line}</p><div class="go">플레이 ▶</div></a>''')

page = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>성경 에피소드 체험판</title>
<meta name="claude:search" content="세 편의 성경 이야기를 픽셀 아트 택틱스 게임처럼 플레이하는 체험판 목록입니다. 에덴동산의 뱀의 질문, 삼손과 들릴라, 바다 위를 걸으신 예수님과 베드로 에피소드를 고를 수 있어요. 남색 창과 금색 테두리의 레트로 게임 화면입니다.">
<style>/*@@FONTS@@*/
html,body{{margin:0;min-height:100%;background:#12151f;color:#e8e2cc;font-family:G11,Batang,sans-serif}}
main{{max-width:1100px;margin:0 auto;padding:48px 28px}}
h1{{font-family:Batang,serif;font-weight:800;color:#f1d98a;font-size:34px;margin:0 0 6px}}
.sub{{color:#a9a48f;margin:0 0 34px;font-size:15px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:22px}}
.card{{display:block;text-decoration:none;color:inherit;background:linear-gradient(#1d2448,#151a33);border:2px solid #c9b077;
 box-shadow:0 0 0 2px #0b0d18,0 8px 24px #0008;padding:22px 22px 18px;transition:transform .15s}}
.card:hover,.card:focus{{transform:translateY(-3px);outline:none;border-color:#f1d98a}}
.no{{font-size:12px;color:#c9b077;letter-spacing:2px}}
.ref{{font-size:13px;color:#a9a48f;margin-top:10px}}
.name{{font-family:Batang,serif;font-weight:800;font-size:26px;color:#f1d98a;margin:4px 0 10px}}
.badge{{font-family:G11,sans-serif;font-weight:400;font-size:12px;color:#12151f;background:#c9b077;padding:2px 6px;margin-left:10px;vertical-align:middle}}
p{{font-family:Batang,serif;font-weight:800;font-size:15px;line-height:1.7;margin:0 0 16px;color:#ddd6bd}}
.go{{text-align:right;color:#f1d98a;font-size:14px}}
.foot{{margin-top:34px;font-size:13px;color:#8d8977;line-height:1.8}}
</style></head><body><main>
<h1>성경 속 에피소드 체험판</h1>
<div class="sub">픽셀 택틱스 스타일 · 가로 화면 · 칸을 눌러 이동하고, Enter나 클릭으로 대화를 넘겨요</div>
<div class="grid">{"".join(cards)}</div>
<div class="foot">성경 본문: 개역개정 · 교훈과 해설 문장은 검토용 초안이에요.<br>"임시 그림" 에피소드는 인물·맵 그림을 새로 그리는 중이에요.</div>
</main></body></html>'''
import build_fonts
page = page.replace("/*@@FONTS@@*/", build_fonts.font_css(page))
(out / "index.html").write_text(page, encoding="utf-8")
print("menu", out / "index.html")
