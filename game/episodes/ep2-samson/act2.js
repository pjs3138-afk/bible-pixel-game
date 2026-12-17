// OVERRIDE
// 삼손 2막: 들릴라의 집 (사사기 16:4-22). 관람 장면: 조작 없이 대화로 진행된다.
var S2map="@@img:map-act2.png@@";
globalThis.__episodeOverride=wf({
  map:S2map,
  sheets:{
    player:{sheet:"@@img:guardian-sheet.png@@",w:65,h:110},
    samson:{sheet:"@@img:samson-sheet.png@@",w:65,h:110},
    delilah:{sheet:"@@img:delilah-sheet.png@@",w:81,h:110},
    phil1:{sheet:"@@img:philistine-sheet.png@@",w:65,h:110},
    phil2:{sheet:"@@img:philistine-sheet.png@@",w:65,h:110}
  },
  zoom:1.4,
  fx:{water:!1,rays:!0},
  opening:{
    title:"2막 · 들릴라의 집",
    verse:"들릴라가 삼손에게 말하되 청하건대 당신의 큰 힘이 무엇으로 말미암아 생기며 어떻게 하면 능히 당신을 결박하여 굴복하게 할 수 있을는지 내게 말하라 하니",
    verseRef:"사사기 16:6",
    situation:"삼손은 태어나기 전부터 하나님께 바쳐진 나실인이었어요. 머리에 삭도를 대지 않는 것이 그 약속의 표시였지요(삿 13:5). 그런데 블레셋 방백들이 들릴라에게 은을 주겠다며 삼손의 힘의 비밀을 알아내라고 했어요(16:5). 들릴라는 세 번 물었고, 삼손은 세 번 다 거짓으로 둘러댔어요.",
    stage:"삼손 2막",
    goal:"지켜보기 · 삼손은 무엇을 내주게 될까요?"
  },
  lesson:null
});

// EPISODE
var S2levels=[
  [2,2,2,2,2,5,5,5,5,5],
  [2,2,2,2,2,5,5,5,5,5],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1]];
var S2types=["gggggddddd","gggggddddd","ddddddpddd","dpppppppdd","wwpddddddd","wwdddddddd"].map(s=>s.split(""));
var S2props=[[2,2],[2,9]]; // 베틀, 물항아리
var S2high=[];S2levels.forEach((r,i)=>r.forEach((v,j)=>{v>=2&&S2high.push([i,j])}));
Object.assign(hx,{d:"마당",p:"돌길",w:"시냇물",g:"포도밭"});
globalThis.__turnOrder=["player","samson","delilah"];
var S2back=-Math.PI/4+.9+Math.PI, S2front=-Math.PI/4+.9;
qg({
  chapter:{book:"사사기 16장",place:"소렉 골짜기"},
  map:{levels:S2levels,types:S2types,step:.5},
  backdrop:{src:S2map,spriteScale:1,frame:{halfW:8.55,top:6.156,bottom:-6.954}},
  blocked:[...S2props,...S2high],
  player:{sheet:"",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,start:[5,4],yaw:S2back},
  npcs:[
    {id:"samson",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[3,1],yaw:S2front+Math.PI/2},
    {id:"delilah",frames:5,rows:3,walkRows:[1,0,2,0],height:1.24,tile:[2,6],yaw:S2back},
    {id:"phil1",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[2,8],yaw:S2back},
    {id:"phil2",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[3,8],yaw:S2back}
  ],
  speakers:{
    player:{name:"수호자",img:"@@img:face-guardian.jpg@@"},
    samson:{name:"삼손",img:"@@img:face-samson.jpg@@"},
    delilah:{name:"들릴라",img:"@@img:face-delilah.jpg@@"}
  },
  decorate:()=>({ready:Promise.resolve()}),
  onAct:async(a,h)=>{
    if(a.act==="begin"){SAM.cutscene(!0);SAM.ghost(h);for(let id of["phil1","phil2"])h.npcs[id].group.visible=!1;SAM.autoplay(h,"delilah")}
    if(a.act==="enter"){await SAM.walk(h,"samson",[[3,2],[3,3],[3,4],[3,5],[3,6]],2.2);SAM.face(h,"samson",[2,6]);SAM.face(h,"delilah",[3,6])}
    if(a.act==="stay"){SAM.face(h,"samson",[3,4]);await SAM.wait(700);SAM.face(h,"samson",[2,6]);await SAM.wait(300)}
    if(a.act==="haircut"){await SAM.fade(.9,700);await SAM.wait(700);await SAM.fade(0,700)}
    if(a.act==="appear"){
      for(let id of["phil1","phil2"]){let g=h.npcs[id].group,y0=g.position.y;g.visible=!0;
        await SAM.tween(380,k=>g.position.y=y0+2*(1-k)*(1-k));SAM.shake(160,3)}}
    if(a.act==="shake"){SAM.face(h,"samson",[3,8]);await SAM.hop(h,"samson",.2,320);await SAM.wait(250);await SAM.hop(h,"samson",.12,280)}
    if(a.act==="seize")await SAM.walkMany(h,[["phil1",[[2,7]]],["phil2",[[3,7]]]],2);
    if(a.act==="dark")await SAM.fade(.6,900);
    if(a.act==="next")await SAM.nextAct("ep2-3.html","3막 · 다곤의 신전","사사기 16장");
  },
  guide:{start:[3,1],tree:[[2,6]],walk:[[3,2],[3,3],[3,4],[3,5],[3,6]],
    marks:[{tiles:S2props,color:0xb06030}]},
  intro:[{act:"begin"}],
  spots:[{
    id:"delilah",tiles:[[2,6]],
    script:[
      {act:"enter"},
      {text:"그 후에 삼손이 소렉 골짜기의 들릴라라 이름하는 여인을 사랑하매",ref:"사사기 16:4"},
      {who:"delilah",text:"당신의 마음이 내게 있지 아니하면서 당신이 어찌 나를 사랑한다 하느냐 당신이 이로써 세 번이나 나를 희롱하고 당신의 큰 힘이 무엇으로 말미암아 생기는지를 내게 말하지 아니하였도다",ref:"사사기 16:15"},
      {text:"날마다 그 말로 그를 재촉하여 조르매 삼손의 마음이 번뇌하여 죽을 지경이라",ref:"사사기 16:16"},
      {who:"player",text:"(수호자의 속삭임) 삼손, 그 비밀은 하나님과 맺은 약속이에요. 이 자리를 떠나세요."},
      {act:"stay"},
      {text:"그러나 삼손은 그 자리를 떠나지 않았어요."},
      {who:"samson",text:"내 머리에는 삭도를 대지 아니하였나니 이는 내가 모태에서부터 하나님의 나실인이 되었음이라 만일 내 머리가 밀리면 내 힘이 내게서 떠나고 나는 약해져서 다른 사람과 같으리라",ref:"사사기 16:17"},
      {text:"들릴라가 삼손에게 자기 무릎을 베고 자게 하고 사람을 불러 그의 머리털 일곱 가닥을 밀고",ref:"사사기 16:19"},
      {act:"haircut"},
      {who:"delilah",text:"삼손이여 블레셋 사람들이 당신에게 들이닥쳤느니라",ref:"사사기 16:20"},
      {act:"appear"},
      {who:"samson",text:"내가 전과 같이 나가서 몸을 떨치리라",ref:"사사기 16:20"},
      {act:"shake"},
      {text:"그러나 여호와께서 이미 자기를 떠나신 줄을 깨닫지 못하였더라",ref:"사사기 16:20"},
      {act:"seize"},
      {text:"블레셋 사람들은 삼손을 붙잡아 가사로 끌고 갔어요. 앞을 보지 못하게 된 삼손은 놋 줄에 매여 옥에서 맷돌을 돌려야 했어요.",ref:"사사기 16:21"},
      {act:"dark"},
      {text:"그의 머리털이 밀린 후에 다시 자라기 시작하니라",ref:"사사기 16:22"}
    ],
    after:[{act:"next"}]
  }]
});
