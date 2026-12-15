// OVERRIDE
// 에피소드 3: 바다 위를 걸으신 예수님과 베드로 (마태복음 14:22-33). 교훈 문장은 Claude 초안이며 목회자 검토용이다.
var E3map="@@img:map.png@@";
var E3peter="@@img:peter-sheet.png@@";
var E3jesus="@@img:jesus-sheet.png@@";
var E3disc="@@img:disciple-sheet.png@@";
globalThis.__episodeOverride=wf({
  map:E3map,
  sheets:{
    player:{sheet:E3peter,w:65,h:110},
    jesus:{sheet:E3jesus,w:65,h:110},
    disc1:{sheet:E3disc,w:65,h:110},
    disc2:{sheet:E3disc,w:65,h:110}
  },
  zoom:1.4,
  fx:{water:!0,rays:!1},
  opening:{
    title:"물 위로 오라",
    verse:"밤 사경에 예수께서 바다 위로 걸어서 제자들에게 오시니",
    verseRef:"마태복음 14:25",
    situation:"예수님은 오병이어로 많은 사람을 먹이신 뒤, 제자들을 배에 태워 먼저 건너편으로 보내시고 홀로 산에 올라 기도하셨어요(마 14:22-23). 배는 육지에서 멀리 떠나 있었고, 거스르는 바람과 물결 때문에 제자들은 밤새 고생하고 있었어요(14:24).",
    stage:"STAGE 3",
    goal:"배 안의 제자들에게 말을 걸어 보세요"
  },
  lesson:{
    kicker:"마태복음 14:22-33 돌아보기",
    title:"바람보다 주님을 바라보기",
    resultFirst:"베드로는 예수님의 \"오라\" 하신 말씀을 듣고 물 위를 걸었어요. 바람을 보고 무서워 빠져 갈 때에도 \"주여 나를 구원하소서\" 하고 예수님을 불렀고, 예수님은 즉시 손을 내밀어 붙잡아 주셨어요.",
    resultRetry:"{n}번째에 베드로가 한 말을 모두 찾았어요. 베드로는 바람을 보고 무서워 빠져 갈 때 \"주여 나를 구원하소서\" 하고 예수님을 불렀고, 예수님은 즉시 손을 내밀어 붙잡아 주셨어요.",
    explain:"베드로가 물 위를 걸을 수 있었던 것은 예수님이 \"오라\" 하신 말씀 때문이었어요. 그런데 눈길이 예수님에게서 바람으로 옮겨 가자 두려움이 커지고 가라앉기 시작했지요. 그래도 예수님은 의심한 베드로를 꾸짖기 전에 먼저 손을 내밀어 건져 주셨어요.",
    moral:"어려운 일 앞에서 바람(문제)보다 예수님을 바라보아요. 믿음이 흔들려 넘어질 때에도 주님을 부르면 손을 내밀어 주세요.",
    verse:"믿음의 주요 또 온전하게 하시는 이인 예수를 바라보자",
    verseRef:"히브리서 12:2",
    next:"마태복음 14:34-36"
  }
});

// EPISODE
var E3fPeter="@@img:face-peter.jpg@@";
var E3fJesus="@@img:face-jesus.jpg@@";
var E3fDisc="@@img:face-disciple.jpg@@";
// 10x6 board of open sea (level 1). The fishing boat is 5x2 tiles (level 2 deck), front-left.
var E3levels=[
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,2,2,2,2,2,1,1,1,1],
  [1,2,2,2,2,2,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1]];
var E3types=["wwwwwwwwww","wwwwwwwwww","wwwwwwwwww","wbbbbbwwww","wbbbbbwwww","wwwwwwwwww"].map(s=>s.split(""));
var E3boat=[];E3types.forEach((r,i)=>r.forEach((t,j)=>{t==="b"&&E3boat.push([i,j])}));
var E3sea=[];E3types.forEach((r,i)=>r.forEach((t,j)=>{t==="w"&&E3sea.push([i,j])}));
var E3mast=[[3,2]];
Object.assign(hx,{w:"바다",b:"배"});
globalThis.__turnOrder=["player","jesus","disc1"];
var E3wait=ms=>new Promise(r=>setTimeout(r,ms));
var E3tween=(ms,f)=>new Promise(r=>{let t0=performance.now();(function g(){let k=Math.min(1,(performance.now()-t0)/ms);f(k);k<1?requestAnimationFrame(g):r()})()});
// storm overlay: rain and wind streaks drawn in code, strength 0..1
var E3storm=(()=>{let cv=document.createElement("canvas");Object.assign(cv.style,{position:"fixed",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none",imageRendering:"pixelated"});
  let st={level:.55,target:.55},drops=[];for(let i=0;i<260;i++)drops.push({x:Math.random(),y:Math.random(),s:.6+Math.random()*.8,l:.5+Math.random()});
  let last=0;function frame(t){requestAnimationFrame(frame);if(t-last<1000/24)return;let dt=Math.min(.1,(t-last)/1000);last=t;
    st.level+=(st.target-st.level)*Math.min(1,dt*1.5);
    let W=cv.width=Math.ceil(innerWidth/2),H=cv.height=Math.ceil(innerHeight/2),c=cv.getContext("2d");c.clearRect(0,0,W,H);
    if(st.level<.01)return;
    c.fillStyle=`rgba(20,30,60,${.18*st.level})`;c.fillRect(0,0,W,H);
    c.strokeStyle=`rgba(190,210,235,${.45*st.level})`;c.lineWidth=1;c.beginPath();
    let n=Math.floor(drops.length*st.level);
    for(let i=0;i<n;i++){let d=drops[i];d.y+=dt*d.s*1.6;d.x-=dt*d.s*.55;if(d.y>1){d.y-=1;d.x=Math.random()*1.3}if(d.x<-.1)d.x+=1.2;
      let x=Math.round(d.x*W),y=Math.round(d.y*H),L=10*d.l;c.moveTo(x,y);c.lineTo(Math.round(x-L*.35),Math.round(y+L))}
    c.stroke();
    // gusts: long pale streaks sliding right to left
    c.strokeStyle=`rgba(220,230,245,${.22*st.level})`;c.beginPath();
    for(let i=0;i<6;i++){let p=((t/1000)*(.25+i*.05)+i*.37)%1,y=Math.round(H*(.15+i*.13)),x=Math.round(W*(1.2-p*1.6));c.moveTo(x,y);c.lineTo(x+Math.round(W*.12),y-3)}
    c.stroke()}
  addEventListener("DOMContentLoaded",()=>{});
  if(!location.search.includes("guide=1"))setTimeout(()=>{document.body.append(cv);requestAnimationFrame(frame)},0);
  return st})();
qg({
  chapter:{book:"마태복음 14장",place:"갈릴리 바다"},
  map:{levels:E3levels,types:E3types,step:.5},
  backdrop:{src:E3map,spriteScale:1,frame:{halfW:8.55,top:6.156,bottom:-6.954}},
  blocked:[...E3mast],
  player:{sheet:E3peter,frames:5,rows:3,walkRows:[1,0,2,0],aspect:65/110,height:1.3,start:[3,4],yaw:-Math.PI/4+.9+Math.PI},
  npcs:[
    {id:"jesus",sheet:E3jesus,frames:5,rows:3,walkRows:[1,0,2,0],aspect:65/110,height:1.34,tile:[1,8],yaw:-Math.PI/4+.9},
    {id:"disc1",sheet:E3disc,frames:5,rows:3,walkRows:[1,0,2,0],aspect:65/110,height:1.3,tile:[4,2],yaw:-Math.PI/4+.9+Math.PI},
    {id:"disc2",sheet:E3disc,frames:5,rows:3,walkRows:[1,0,2,0],aspect:65/110,height:1.3,tile:[4,4],yaw:-Math.PI/4+.9+Math.PI}
  ],
  speakers:{
    player:{name:"베드로",img:E3fPeter},
    jesus:{name:"예수님",img:E3fJesus},
    disc1:{name:"제자들",img:E3fDisc}
  },
  decorate:({scene})=>{
    // moonlit night: cool, dimmer light on the sprites
    scene.traverse(o=>{if(o.isHemisphereLight){o.color.set(0x8a9cc8);o.groundColor.set(0x1c2238);o.intensity=1}
      if(o.isDirectionalLight){o.color.set(0xb4c4ff);o.intensity=1.7;o.position.set(6,9,-4)}});
    return{ready:Promise.resolve()}},
  onAct:async(a,h)=>{
    let s=h.cfg;
    if(a.act==="hideJesus")h.npcs.jesus.group.visible=!1;
    if(a.act==="showJesus"){let g=h.npcs.jesus.group;g.visible=!0;let m=h.npcs.jesus.quad.material;m.transparent=!0;await E3tween(900,k=>{m.opacity=k});m.transparent=!1}
    if(a.act==="openSea"){for(let [r,c] of E3sea)if(!(r===1&&c===8))h.blocked.delete(h.key(r,c));globalThis.__rangeDirty=1}
    if(a.act==="storm")E3storm.target=1;
    if(a.act==="calm")E3storm.target=0;
    if(a.act==="sink"){
      let T=h.THREE,y=h.tiles.center(...h.me.tile).y+.05;
      h.renderer.localClippingEnabled=!0;h.player.quad.material.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),-y)];
      await E3tween(900,k=>{s.__sink=.62*k})}
    if(a.act==="rise"){await E3tween(500,k=>{s.__sink=.62*(1-k)});h.player.quad.material.clippingPlanes=[]}
    if(a.act==="board"){
      // 베드로와 예수님이 함께 배에 오른다
      let g=h.npcs.jesus.group,from=g.position.clone(),to=h.tiles.center(4,5);
      h.blocked.delete(h.key(1,8));
      await new Promise(r=>h.walkTo([3,5],r));
      await E3tween(1100,k=>{g.position.set(from.x+(to.x-from.x)*k,from.y+(to.y-from.y)*k+Math.sin(k*Math.PI)*.15,from.z+(to.z-from.z)*k)});
      h.npcs.jesus.yaw=-Math.PI/4+.9+Math.PI}
  },
  guide:{start:[3,4],tree:[[1,8]],walk:[[3,5],[3,6],[2,6],[2,7],[1,7]],
    marks:[{tiles:E3boat.filter(([r,c])=>!(r===3&&c===4)&&!(r===3&&c===5)&&!(r===3&&c===2)),color:0x9a6a3a},{tiles:E3mast,color:0x5a3a20},{tiles:[[3,5]],color:0xe6dca0}]},
  intro:[
    {act:"hideJesus"},
    {hint:"배 안의 제자들에게 말을 걸어 보세요 (칸을 누르면 이동)"}
  ],
  spots:[{
    id:"disc1",tiles:[[4,2]],stand:[[3,3],[4,3]],
    script:[
      {text:"밤 사경, 거센 물결 위로 누군가 배를 향해 걸어오고 있었어요.",ref:"마태복음 14:25"},
      {act:"showJesus"},
      {who:"disc1",text:"유령이다!",ref:"마태복음 14:26"},
      {text:"제자들이 그가 바다 위로 걸어오심을 보고 놀라 유령이라 하며 무서워하여 소리 지르거늘",ref:"마태복음 14:26"},
      {who:"jesus",text:"안심하라 나니 두려워하지 말라",ref:"마태복음 14:27"},
      {choice:{who:"player",prompt:"베드로는 예수님께 무엇이라고 대답했을까?",options:[
        {text:"유령이 사라질 때까지 배 안에 숨어 있자.",reply:[{text:"다른 제자들은 두려워했지만 베드로는 숨지 않았어요. 베드로가 예수님께 무엇을 청했는지 다시 떠올려 볼까요?"}]},
        {text:"주여 만일 주님이시거든 나를 명하사 물 위로 오라 하소서",ref:"마태복음 14:28",correct:!0,reply:[{text:"맞아요! 베드로는 예수님의 말씀만 있으면 물 위라도 가겠다고 했어요.",ref:"마태복음 14:28"}]}
      ]}},
      {who:"jesus",text:"오라",ref:"마태복음 14:29"},
      {act:"openSea"}
    ],
    after:[{hint:"물 위로 걸어 예수님께 가 보세요"}]
  },{
    id:"jesus",tiles:[[1,8]],stand:[[1,7],[2,8],[0,8],[1,9]],requires:"disc1",
    script:[
      {text:"베드로가 배에서 내려 물 위로 걸어서 예수께로 가되",ref:"마태복음 14:29"},
      {act:"storm"},
      {text:"바람을 보고 무서워 빠져 가는지라",ref:"마태복음 14:30"},
      {act:"sink"},
      {choice:{who:"player",prompt:"물에 빠져 가는 베드로는 무엇이라고 외쳤을까?",options:[
        {text:"주여 나를 구원하소서",ref:"마태복음 14:30",correct:!0,reply:[{text:"맞아요! 베드로는 가라앉는 그 순간에 예수님을 불렀어요.",ref:"마태복음 14:30"}]},
        {text:"혼자 헤엄쳐서 배로 돌아가야지.",reply:[{text:"거센 밤바다에서 베드로가 의지할 분은 예수님뿐이었어요. 다시 생각해 볼까요?"}]}
      ]}},
      {text:"예수께서 즉시 손을 내밀어 그를 붙잡으시며",ref:"마태복음 14:31"},
      {act:"rise"},
      {who:"jesus",text:"믿음이 작은 자여 왜 의심하였느냐",ref:"마태복음 14:31"},
      {act:"board"},
      {act:"calm"},
      {text:"배에 함께 오르매 바람이 그치는지라",ref:"마태복음 14:32"},
      {who:"disc1",text:"진실로 하나님의 아들이로소이다",ref:"마태복음 14:33"}
    ],
    after:[{hint:""},{end:"에피소드 끝"}]
  }]
});
