// 삼손 편 공통 (3막). 관람 장면 연출과 효과를 코드로 그린다.
// 플레이어는 "보이지 않는 수호자"(작은 빛)이고, 성경 인물의 결정은 대신하지 않는다.
// 대사의 성경 구절은 개역개정 기준이며 본문 대조는 아직 하지 않았다(미검증). 교훈 문장은 목회자 검토용 초안.
var SAM=(()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const tween=(ms,f)=>new Promise(r=>{let t0=performance.now();(function g(){let k=Math.min(1,(performance.now()-t0)/Math.max(1,ms));f(k);k<1?requestAnimationFrame(g):r()})()});
  const ease=k=>k<.5?2*k*k:1-(-2*k+2)**2/2;
  const css=document.createElement("style");
  css.textContent=`body.cutscene .tx-status,body.cutscene .tx-menu,body.cutscene .tx-turn,body.cutscene .tx-tile{display:none!important}
.sam-veil{position:fixed;inset:0;background:#000;opacity:0;transition:opacity .8s;z-index:2;pointer-events:none}
.sam-flash{position:fixed;inset:0;background:#fff6dc;opacity:0;transition:opacity .25s;z-index:39;pointer-events:none;mix-blend-mode:screen}
.sam-act{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:41;color:#f1d98a;font-family:Batang,serif;font-weight:800;font-size:34px;text-align:center;opacity:0;transition:opacity .8s;pointer-events:none}
.sam-act small{display:block;font-family:G11,sans-serif;font-weight:400;font-size:16px;color:#cfc8ae;margin-top:12px}`;
  document.head.append(css);
  const veil=document.createElement("div");veil.className="sam-veil";
  const flashEl=document.createElement("div");flashEl.className="sam-flash";
  addEventListener("DOMContentLoaded",()=>document.body.append(veil,flashEl));
  if(document.body)document.body.append(veil,flashEl);

  // NPC를 칸에서 칸으로 걷게 한다
  async function walk(h,id,path,speed=2.4){
    let n=h.npcs[id],g=n.group;n.anim=!0;
    for(const t of path){let a=g.position.clone(),b=h.tiles.center(...t);
      n.yaw=Math.atan2(b.x-a.x,b.z-a.z);
      await tween(Math.hypot(b.x-a.x,b.z-a.z)/speed*1000,k=>g.position.set(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,a.z+(b.z-a.z)*k))}
    n.anim=!1}
  function face(h,id,t){let n=h.npcs[id],a=n.group.position,b=h.tiles.center(...t);n.yaw=Math.atan2(b.x-a.x,b.z-a.z)}
  function walkMany(h,moves,speed){return Promise.all(moves.map(([id,path])=>walk(h,id,path,speed)))}
  // 부딪혀 한 칸 밀려났다가 판 밖으로 달아나며 사라진다 (쓰러지거나 다치는 모습은 그리지 않는다)
  async function flee(h,id,away){
    let n=h.npcs[id],g=n.group,m=n.quad.material,a=g.position.clone(),b=h.tiles.center(...away);
    let dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1;
    await tween(220,k=>g.position.set(a.x+dx/L*.45*k,a.y+Math.sin(k*Math.PI)*.25,a.z+dz/L*.45*k));
    n.yaw=Math.atan2(dx,dz);n.anim=!0;m.transparent=!0;m.alphaTest=.01;let c=g.position.clone();
    await tween(1100,k=>{g.position.set(c.x+(b.x-c.x)*k,c.y,c.z+(b.z-c.z)*k);m.opacity=k<.6?1:1-(k-.6)/.4});
    g.visible=!1;n.anim=!1;m.opacity=1}
  function hop(h,id,height=.3,ms=260){let g=h.npcs[id].group,y=g.position.y;return tween(ms,k=>g.position.y=y+Math.sin(k*Math.PI)*height)}
  // 따뜻한 빛 (여호와의 영이 임하심, 힘이 돌아옴). 사라지게 하려면 glow(h,id,0)
  const glows={};
  function makeGlowTex(T){let c=document.createElement("canvas");c.width=c.height=64;let x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,32);
    g.addColorStop(0,"rgba(255,244,200,1)");g.addColorStop(.35,"rgba(255,220,140,.55)");g.addColorStop(1,"rgba(255,200,120,0)");x.fillStyle=g;x.fillRect(0,0,64,64);
    let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
  async function glow(h,id,on=1,ms=700){
    let T=h.THREE,n=h.npcs[id];let s=glows[id];
    if(!s){s=new T.Sprite(new T.SpriteMaterial({map:makeGlowTex(T),transparent:!0,depthWrite:!1,blending:T.AdditiveBlending,opacity:0}));
      s.scale.set(2.2,2.6,1);s.position.set(0,.75,0);s.renderOrder=9;n.group.add(s);glows[id]=s}
    let o0=s.material.opacity;await tween(ms,k=>s.material.opacity=o0+(on*.9-o0)*k)}
  function pulse(h,id){let s=glows[id];if(!s)return;let t0=performance.now();(function f(){if(!s.material.opacity)return;s.scale.setScalar(1);s.scale.set(2.2+Math.sin((performance.now()-t0)/260)*.15,2.6+Math.sin((performance.now()-t0)/260)*.15,1);requestAnimationFrame(f)})()}
  // 작은 빛 조각이 흩어진다 (밧줄이 끊어짐, 부딪힘)
  function burst(h,at,color=0xfff0c0,n=18){
    let T=h.THREE,p=h.tiles.center(...at),geo=new T.BufferGeometry(),pos=new Float32Array(n*3),vel=[];
    for(let i=0;i<n;i++){pos.set([p.x,p.y+.7,p.z],i*3);let a=Math.random()*6.28,s=.8+Math.random()*1.4;vel.push([Math.cos(a)*s,1+Math.random()*1.5,Math.sin(a)*s])}
    geo.setAttribute("position",new T.BufferAttribute(pos,3));
    let mat=new T.PointsMaterial({color,size:5,sizeAttenuation:!1,transparent:!0,depthWrite:!1}),pts=new T.Points(geo,mat);pts.renderOrder=12;h.scene.add(pts);
    return tween(700,k=>{for(let i=0;i<n;i++){pos[i*3]=p.x+vel[i][0]*k*.6;pos[i*3+1]=p.y+.7+vel[i][1]*k*.6-1.6*k*k;pos[i*3+2]=p.z+vel[i][2]*k*.6}
      geo.attributes.position.needsUpdate=!0;mat.opacity=1-k}).then(()=>h.scene.remove(pts))}
  function flash(ms=180){flashEl.style.opacity=.75;return wait(ms).then(()=>{flashEl.style.opacity=0;return wait(250)})}
  async function fade(to,ms=800){veil.style.transition=`opacity ${ms}ms`;veil.style.opacity=to;await wait(ms+50)}
  // 화면 흔들림
  function shake(ms,amp){let els=[...document.querySelectorAll("canvas#stage,img.backdrop,.fx-layer")];
    return tween(ms,k=>{let a=amp*(1-k*.3),x=(Math.random()-.5)*2*a,y=(Math.random()-.5)*2*a;for(let e of els)e.style.transform=k<1?`translate(${x}px,${y}px)`:""})}
  // 스프라이트 시트 바꾸기 (머리를 민 삼손 등)
  function swapSheet(h,id,src){return new Promise(r=>{let im=new Image();im.onload=()=>{let t=h.npcs[id].quad.material.map;t.image=im;t.needsUpdate=!0;r()};im.src=src})}
  // 다음 막으로
  async function nextAct(href,title,sub){
    let el=document.createElement("div");el.className="sam-act";el.innerHTML=`${title}<small>${sub??""}</small>`;
    veil.style.zIndex=40;await fade(1,900);document.body.append(el);await wait(30);el.style.opacity=1;await wait(1700);location.href=href}
  // 시작 카드가 닫히면 관람 장면을 자동으로 시작한다
  async function autoplay(h,id){
    while(document.body.classList.contains("tx-opening"))await wait(100);
    await wait(500);h.trigger(h.cfg.spots.find(s=>s.id===id))}
  function cutscene(on){document.body.classList.toggle("cutscene",on)}
  // 수호자(빛)는 반투명하게 떠 있다
  function ghost(h,op=.75){let m=h.player.quad.material;m.transparent=!0;m.opacity=op;m.depthWrite=!1;m.alphaTest=.04;m.needsUpdate=!0}
  return{wait,tween,ease,walk,walkMany,face,flee,hop,glow,pulse,burst,flash,fade,shake,swapSheet,nextAct,autoplay,cutscene,ghost}
})();
