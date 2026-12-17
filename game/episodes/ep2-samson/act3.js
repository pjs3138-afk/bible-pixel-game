// OVERRIDE
// 삼손 3막: 다곤의 신전 (사사기 16:23-30). 플레이 장면: 수호자가 삼손 곁으로 가면 삼손의 기도를 고른다.
var S3map="@@img:map-act3.png@@";
globalThis.__episodeOverride=wf({
  map:S3map,
  sheets:{
    player:{sheet:"@@img:guardian-sheet.png@@",w:65,h:110},
    samson:{sheet:"@@img:samson-shorn-sheet.png@@",w:65,h:110},
    boy:{sheet:"@@img:boy-sheet.png@@",w:65,h:110},
    lord1:{sheet:"@@img:lord-sheet.png@@",w:65,h:110},
    lord2:{sheet:"@@img:lord-sheet.png@@",w:65,h:110},
    lord3:{sheet:"@@img:lord-sheet.png@@",w:65,h:110}
  },
  zoom:1.4,
  fx:{water:!1,rays:!0},
  opening:{
    title:"3막 · 다곤의 신전",
    verse:"삼손이 여호와께 부르짖어 이르되 주 여호와여 구하옵나니 나를 생각하옵소서 하나님이여 구하옵나니 이번만 나를 강하게 하사",
    verseRef:"사사기 16:28",
    situation:"블레셋 방백들은 자기들의 신 다곤이 삼손을 넘겨주었다며 가사의 신전에 모여 큰 잔치를 열었어요(삿 16:23-24). 그리고 옥에 갇힌 삼손을 불러내 놀림거리로 삼으려 했어요. 수호자인 당신은 결과를 바꿀 수 없어요. 하지만 삼손 곁에 서서 마지막 순간을 함께할 수 있어요.",
    stage:"삼손 3막",
    goal:"삼손 곁으로 가서 삼손의 마지막 기도를 찾으세요"
  },
  lesson:{
    kicker:"사사기 15-16장 돌아보기",
    title:"넘어진 자리에서 다시 하나님께",
    resultFirst:"삼손이 자기 힘이 아니라 하나님께 힘을 구한 기도를 바로 찾았어요. 하나님은 모든 것을 잃은 삼손의 부르짖음을 들으셨어요.",
    resultRetry:"{n}번째에 삼손의 기도를 찾았어요. 삼손은 자기 힘이 아니라 하나님께 힘을 구했고, 하나님은 모든 것을 잃은 삼손의 부르짖음을 들으셨어요.",
    explain:"레히에서 삼손을 강하게 하신 분은 여호와의 영이었어요(15:14). 그러나 삼손은 들릴라에게 하나님과의 약속을 내주었고, 여호와께서 떠나신 줄도 몰랐어요(16:20). 눈과 자유를 잃은 뒤에야 삼손은 다시 하나님을 불렀고, 하나님은 그 기도에 응답하셨어요.",
    moral:"우리의 힘은 하나님께로부터 와요. 크게 넘어졌을 때에도 하나님께 돌아가 부르짖으면 하나님은 들으세요.",
    verse:"환난 날에 나를 부르라 내가 너를 건지리니 네가 나를 영화롭게 하리로다",
    verseRef:"시편 50:15",
    next:"에피소드 3 · 바다 위를 걷다"
  }
});

// EPISODE
var S3levels=[
  [3,3,3,3,3,3,3,3,3,3],
  [2,2,2,2,2,2,2,2,2,2],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1]];
var S3types=["pppppppppp","pppppppppp","dddddddddd","ddddpddddd","dddppddddd","pppppddddd"].map(s=>s.split(""));
var S3pillars=[[2,3],[2,5]];
var S3high=[];S3levels.forEach((r,i)=>r.forEach((v,j)=>{v>=2&&S3high.push([i,j])}));
Object.assign(hx,{d:"신전 바닥",p:"돌 바닥"});
globalThis.__turnOrder=["player","samson","boy"];
var S3back=-Math.PI/4+.9+Math.PI, S3front=-Math.PI/4+.9;
// 무너지는 신전: 흔들림, 떨어지는 돌, 먼지
async function S3collapse(h){
  let T=h.THREE,n=260,geo=new T.BufferGeometry(),pos=new Float32Array(n*3),v=[];
  for(let i=0;i<n;i++){let x=(Math.random()-.5)*9,z=(Math.random()-.5)*5;pos.set([x,6+Math.random()*6,z],i*3);v.push(2.5+Math.random()*3)}
  geo.setAttribute("position",new T.BufferAttribute(pos,3));
  let mat=new T.PointsMaterial({color:0x9a8670,size:6,sizeAttenuation:!1,transparent:!0,depthWrite:!1}),pts=new T.Points(geo,mat);pts.renderOrder=13;h.scene.add(pts);
  let dust=document.createElement("div");Object.assign(dust.style,{position:"fixed",inset:0,background:"radial-gradient(ellipse at 50% 55%,rgba(190,170,140,.0),rgba(120,100,80,.85))",opacity:0,transition:"opacity 1.6s",zIndex:2,pointerEvents:"none"});
  document.body.append(dust);
  SAM.flash(220);
  let t0=performance.now();let fall=()=>{let dt=(performance.now()-t0)/1000;for(let i=0;i<n;i++)pos[i*3+1]=Math.max(-1,pos[i*3+1]-v[i]*.016*(1+dt));geo.attributes.position.needsUpdate=!0};
  let loop=!0;(function f(){if(!loop)return;fall();requestAnimationFrame(f)})();
  for(let id of["lord1","lord2","lord3"]){let m=h.npcs[id].quad.material;m.transparent=!0;m.alphaTest=.01;SAM.tween(1400,k=>m.opacity=1-k)}
  setTimeout(()=>dust.style.opacity=1,500);
  await SAM.shake(2600,9);
  await SAM.fade(.75,900);loop=!1;
}
qg({
  chapter:{book:"사사기 16장",place:"가사 · 다곤의 신전"},
  map:{levels:S3levels,types:S3types,step:.5},
  backdrop:{src:S3map,spriteScale:1,frame:{halfW:8.55,top:6.156,bottom:-6.954}},
  blocked:[...S3pillars,...S3high],
  player:{sheet:"",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,start:[4,7],yaw:S3back},
  npcs:[
    {id:"samson",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[5,1],yaw:S3front+Math.PI/2},
    {id:"boy",frames:5,rows:3,walkRows:[1,0,2,0],height:1.05,tile:[5,2],yaw:S3front+Math.PI/2},
    {id:"lord1",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[0,2],yaw:S3front},
    {id:"lord2",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[0,4],yaw:S3front},
    {id:"lord3",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[0,7],yaw:S3front}
  ],
  speakers:{
    player:{name:"수호자",img:"@@img:face-guardian.jpg@@"},
    samson:{name:"삼손",img:"@@img:face-samson-shorn.jpg@@"},
    boy:{name:"소년",img:"@@img:face-boy.jpg@@"},
    lord1:{name:"블레셋 방백",img:"@@img:face-lord.jpg@@"}
  },
  decorate:()=>({ready:Promise.resolve()}),
  onAct:async(a,h)=>{
    if(a.act==="begin"){SAM.cutscene(!0);SAM.ghost(h,.9);SAM.autoplay(h,"boy")}
    if(a.act==="enter"){
      await SAM.walkMany(h,[["samson",[[4,1],[4,2],[3,2],[3,3]]],["boy",[[4,2],[4,3],[3,3],[3,4]]]],1.6);
      SAM.face(h,"samson",[3,4]);SAM.face(h,"boy",[3,3])}
    if(a.act==="pillars"){
      // 소년이 비켜서고 삼손을 두 기둥 사이로 이끈다
      await SAM.walk(h,"boy",[[3,5]],1.4);
      await SAM.walk(h,"samson",[[3,4],[2,4]],1.2);
      SAM.face(h,"samson",[3,4]);SAM.face(h,"boy",[2,4]);
      for(const k of[[5,1],[5,2]])h.blocked.delete(h.key(...k));
      for(const k of[[2,4],[3,5]])h.blocked.add(h.key(...k));globalThis.__rangeDirty=1}
    if(a.act==="play"){SAM.cutscene(!1)}
    if(a.act==="power"){await SAM.glow(h,"samson",1,900);SAM.pulse(h,"samson");await SAM.flash(160)}
    if(a.act==="push"){SAM.face(h,"samson",[3,4]);await SAM.hop(h,"samson",.15,300);SAM.shake(500,3);await SAM.wait(500)}
    if(a.act==="collapse")await S3collapse(h);
  },
  guide:{start:[5,1],tree:[[2,4]],walk:[[4,1],[4,2],[3,2],[3,3],[3,4]],
    marks:[{tiles:S3pillars,color:0xd8d0b8},{tiles:[[0,2],[0,4],[0,7]],color:0x8a5cc0}]},
  intro:[{act:"begin"}],
  spots:[{
    id:"boy",tiles:[[5,2]],auto:!1,
    script:[
      {text:"블레셋 사람의 방백들이 모여 그들의 신 다곤에게 큰 제사를 드리고 즐거워하였어요.",ref:"사사기 16:23"},
      {who:"lord1",text:"삼손을 불러 우리를 위하여 재주를 부리게 하자",ref:"사사기 16:25"},
      {act:"enter"},
      {text:"한 소년이 앞을 보지 못하는 삼손의 손을 붙들고 신전 안으로 이끌고 들어왔어요."},
      {who:"samson",text:"나에게 이 집을 버틴 기둥을 찾아 그것을 의지하게 하라",ref:"사사기 16:26"},
      {act:"pillars"},
      {text:"그 집에는 남녀가 가득하니 블레셋 방백들도 다 거기에 있었어요.",ref:"사사기 16:27"},
      {act:"play"}
    ],
    after:[{hint:"수호자가 되어 삼손 곁으로 가 보세요 (칸을 누르면 이동)"}]
  },{
    id:"samson",tiles:[[2,4]],stand:[[3,4],[3,3]],requires:"boy",
    script:[
      {who:"player",text:"(수호자의 속삭임) 삼손, 하나님은 아직 당신을 잊지 않으셨어요."},
      {text:"두 기둥 사이에 선 삼손은 마지막으로 하나님을 생각했어요."},
      {choice:{who:"samson",prompt:"삼손은 하나님께 어떻게 기도했을까?",options:[
        {text:"내 머리털이 다시 자랐으니, 이제 내 힘으로 기둥을 밀 수 있다.",reply:[{text:"삼손의 힘은 처음부터 머리털이 아니라 하나님께 있었어요. 머리털은 하나님과의 약속을 지킨다는 표시였지요. 다시 골라 볼까요?"}]},
        {text:"주 여호와여 구하옵나니 나를 생각하옵소서 하나님이여 구하옵나니 이번만 나를 강하게 하사",ref:"사사기 16:28",correct:!0,reply:[{text:"맞아요! 삼손은 자기 힘이 아니라 하나님께 힘을 구했어요.",ref:"사사기 16:28"}]},
        {text:"하나님은 이미 나를 떠나셨으니 기도해도 소용없다.",reply:[{text:"삼손은 크게 넘어졌지만 하나님께 다시 부르짖었어요. 하나님은 돌아오는 사람의 기도를 들으세요. 다시 골라 볼까요?"}]}
      ]}},
      {act:"power"},
      {text:"삼손이 집을 버틴 두 기둥 가운데 하나는 왼손으로 하나는 오른손으로 껴 의지하고",ref:"사사기 16:29"},
      {act:"push"},
      {act:"collapse"},
      {text:"삼손이 힘을 다하여 몸을 굽히자 그 집이 무너졌어요. 삼손도 그곳에서 생을 마쳤어요.",ref:"사사기 16:30"}
    ],
    after:[{hint:""},{end:"삼손 편 끝"}]
  }]
});
