"""Turn the bundled ep1 tactics HTML (base_raw.html) into the shared engine template.

Applies small, named patches so later episodes can add script actions,
gated spots, NPC-less spots, extra tile names and a custom turn order.
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding="utf-8").read()

PATCHES = [
    # expose internals for episode hooks (acts, unblocking tiles, sinking)
    ("let F={tile:[...s.player.start],path:[],seg:0,moving:!1,onArrive:null};",
     "let F={tile:[...s.player.start],path:[],seg:0,moving:!1,onArrive:null};"
     "s.__h={THREE:qi,scene:x,tiles:p,player:Y,npcs:C,me:F,blocked:b,key:_,renderer:l,get camera(){return V},put:y,at:w,walkTo:(...a)=>Yt(...a),trigger:Z=>q(Z),cfg:s};"),
    # script actions: {act:"name", ...}
    ('if("hint"in A){ot.setHint(A.hint);continue}',
     'if("hint"in A){ot.setHint(A.hint);continue}if(A.act){await s.onAct?.(A,s.__h);continue}'),
    # player vertical offset (sinking) while standing
    ("if(!F.moving){let P=p.center(...F.tile);Y.group.position.set(P.x,P.y,P.z)}",
     "if(!F.moving){let P=p.center(...F.tile);Y.group.position.set(P.x,P.y-(s.__sink||0),P.z)}"),
    # arrow over a spot without an NPC: use spot.arrow tile or skip
    ("let P=C[H.id];Wt.copy(P.group.position),Wt.y+=P.height+.15",
     "let P=C[H.id];if(P)Wt.copy(P.group.position),Wt.y+=P.height+.15;else{let Z=p.center(...(H.arrow??H.tiles[0]));Wt.set(Z.x,Z.y+1.3,Z.z)}"),
    # spots may require another spot first
    ("let A=Ct(L),H=Lt()??(A&&it(...A));if(H){",
     "let A=Ct(L),H=Lt()??(A&&it(...A));if(H&&H.requires&&!s.spots.find(Z=>Z.id===H.requires)?.done)H=null;if(H){"),
    ("lt=([L,A])=>s.spots.find(H=>!H.done&&",
     "lt=([L,A])=>s.spots.find(H=>!H.done&&!(H.requires&&!s.spots.find(Z=>Z.id===H.requires)?.done)&&(H.auto!==!1)&&"),
    # turn order list and range refresh
    ('["player","adam","serpent"].filter(W=>Y[W])',
     '(globalThis.__turnOrder??["player","adam","serpent"]).filter(W=>Y[W])'),
    ("et!==Q&&!d.moving&&(ut=$(d.tile),Q=et,O(X))",
     "(et!==Q||globalThis.__rangeDirty)&&!d.moving&&(ut=$(d.tile),Q=et,globalThis.__rangeDirty=0,O(X))"),
    # guide render: extra coloured tile groups {tiles,color}
    ("for(let j of L.tree??[])A(j,14043709);",
     "for(let j of L.tree??[])A(j,14043709);for(let m of L.marks??[])for(let j of m.tiles)A(j,m.color);"),
    # keep script actions in the intro when an opening card replaces the intro text
    ('intro:i?a.intro.filter(u=>"hint"in u):a.intro', 'intro:i?a.intro.filter(u=>"hint"in u||u.act):a.intro'),
    # guide render: publish where the backdrop image would sit, so the guide can be cropped 1:1
    ('l.render(x,V),window.__guideReady=!0',
     'l.render(x,V),window.__guideRect=(()=>{let f=s.backdrop.frame,W=a.clientWidth,Hh=a.clientHeight,mx=W/(V.right-V.left),my=Hh/(V.top-V.bottom);return{x:(-f.halfW-V.left)*mx,y:(V.top-f.top)*my,width:2*f.halfW*mx,height:(f.top-f.bottom)*my}})(),window.__guideReady=!0'),
    # guide render ignores the tactics zoom so the whole board frame fits the window
    ('P=s.view?.zoom', 'P=location.search.includes("guide=1")?1:s.view?.zoom'),
    # guide marks on water tiles sit on the water surface, not under it
    ('Mt.position.set(Nt.x,Nt.y+.01,Nt.z)', 'Mt.position.set(Nt.x,Nt.y+(e[j][st]==="w"?.2:.01),Nt.z)'),
    # plain guide (no start/path marks) doubles as a stand-in map before the painted one exists
    ('let L=s.guide??{}', 'let L=window.__plainGuide?{marks:s.guide?.marks}:s.guide??{}'),
    # demo menu: a "back to list" button on the lesson window when the page sets __menuHref
    ('data-act="again">\\uCC98\\uC74C\\uBD80\\uD130 \\uB2E4\\uC2DC</button>',
     'data-act="again">\\uCC98\\uC74C\\uBD80\\uD130 \\uB2E4\\uC2DC</button>${globalThis.__menuHref?`<a class="tx-btn" href="${globalThis.__menuHref}" style="margin-left:10px;text-decoration:none;display:inline-block">\\uBAA9\\uB85D\\uC73C\\uB85C</a>`:""}'),
    # NPCs can play their walk cycle while a script moves them (npc.anim = true)
    ("for(let P of Object.values(C))P.update(V);",
     "for(let P of Object.values(C))P.update(V,P.anim?{moving:!0,phase:L*12}:void 0);"),
    # cutscene (body.cutscene): no movement range, cursor or spot arrow
    ('B=document.body.classList.contains("tx-ended")||s.inScript()',
     'B=document.body.classList.contains("tx-ended")||document.body.classList.contains("cutscene")||s.inScript()'),
    ("if(nt.visible=!!H&&!_t,H)", 'if(nt.visible=!!H&&!_t&&!document.body.classList.contains("cutscene"),H)'),
    # page title
    ("<title>에피소드 플레이 (택틱스)</title>", "<title>@@TITLE@@</title>"),
]
import re
# fonts: the bundled subsets had no Hangul glyphs; build.py re-embeds proper subsets
s, nf = re.subn(r"@font-face\{font-family:(Batang|G11|G9);src:url\(data:font/woff2;base64,[A-Za-z0-9+/=]+\) format\('woff2'\);font-display:block\}", "", s)
if nf != 3:
    sys.exit(f"font faces found {nf}")
s = s.replace("<style>", "<style>/*@@FONTS@@*/", 1)
for old, new in PATCHES:
    n = s.count(old)
    if n != 1:
        sys.exit(f"patch anchor found {n} times: {old[:60]}")
    s = s.replace(old, new)
open(dst, "w", encoding="utf-8").write(s)
print("ok", len(s))
