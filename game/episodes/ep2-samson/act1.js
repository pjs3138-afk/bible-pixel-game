// OVERRIDE
// 삼손 1막: 레히의 턱뼈 (사사기 15:9-19). 관람 장면: 조작 없이 연출로 진행된다.
var S1map="@@img:map-act1.png@@";
globalThis.__episodeOverride=wf({
  map:S1map,
  sheets:{
    player:{sheet:"@@img:guardian-sheet.png@@",w:65,h:110},
    samson:{sheet:"@@img:samson-sheet.png@@",w:65,h:110},
    phil1:{sheet:"@@img:philistine-sheet.png@@",w:65,h:110},
    phil2:{sheet:"@@img:philistine-sheet.png@@",w:65,h:110},
    phil3:{sheet:"@@img:philistine-sheet.png@@",w:65,h:110},
    phil4:{sheet:"@@img:philistine-sheet.png@@",w:65,h:110}
  },
  zoom:1.4,
  fx:{water:!1,rays:!0},
  opening:{
    title:"1막 · 레히의 턱뼈",
    verse:"삼손이 레히에 이르매 블레셋 사람들이 그에게로 마주 나가며 소리 지를 때에 여호와의 영이 삼손에게 갑자기 임하시매 그의 팔 위의 밧줄이 불탄 삼과 같이 그의 결박되었던 손에서 떨어진지라",
    verseRef:"사사기 15:14",
    situation:"블레셋 사람들이 삼손을 잡으려고 유다 땅 레히로 몰려왔어요. 겁이 난 유다 사람들은 삼손을 새 밧줄 둘로 묶어 블레셋 사람들에게 넘겨주었어요(삿 15:9-13). 당신은 보이지 않는 수호자예요. 먼저 삼손에게 무슨 일이 일어나는지 지켜보세요.",
    stage:"삼손 1막",
    goal:"지켜보기 · 삼손의 힘은 어디에서 왔을까요?"
  },
  lesson:null
});

// EPISODE
var S1levels=[
  [4,4,3,3,2,2,2,3,3,4],
  [3,3,2,2,1,1,1,2,2,3],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1]];
var S1types=["dddddddddd","dddddddddd","ggggddgggg","gggddddggg","ggddddddgg","gggggggggg"].map(s=>s.split(""));
var S1high=[];S1levels.forEach((r,i)=>r.forEach((v,j)=>{v>=2&&S1high.push([i,j])}));
var S1spring=[4,1];
Object.assign(hx,{d:"바위 땅",g:"마른 풀밭"});
globalThis.__turnOrder=["player","samson","phil1"];
var S1back=-Math.PI/4+.9+Math.PI, S1front=-Math.PI/4+.9;
// 바위 틈에서 샘이 솟는다 (코드로 그림)
async function S1springFx(h){
  let T=h.THREE,p=h.tiles.center(...S1spring);
  let disc=new T.Mesh(new T.CircleGeometry(.42,20),new T.MeshBasicMaterial({color:0x5fb4d8,transparent:!0,opacity:0,depthWrite:!1}));
  disc.rotation.x=-Math.PI/2;disc.position.set(p.x,p.y+.03,p.z);disc.scale.setScalar(.1);h.scene.add(disc);
  for(let i=0;i<3;i++)SAM.burst(h,S1spring,0xbfe8ff,14);
  await SAM.tween(900,k=>{disc.scale.setScalar(.1+.9*SAM.ease(k));disc.material.opacity=.85*k});
  (function sparkle(){if(!disc.parent)return;SAM.burst(h,S1spring,0xdff6ff,4);setTimeout(sparkle,700)})();
}
qg({
  chapter:{book:"사사기 15장",place:"레히"},
  map:{levels:S1levels,types:S1types,step:.5},
  backdrop:{src:S1map,spriteScale:1,frame:{halfW:8.55,top:6.156,bottom:-6.954}},
  blocked:[...S1high],
  player:{sheet:"",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,start:[2,0],yaw:S1front},
  npcs:[
    {id:"samson",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[3,3],yaw:S1front+Math.PI/2},
    {id:"phil1",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[2,8],yaw:S1back},
    {id:"phil2",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[3,9],yaw:S1back},
    {id:"phil3",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[4,8],yaw:S1back},
    {id:"phil4",frames:5,rows:3,walkRows:[1,0,2,0],height:1.3,tile:[5,9],yaw:S1back}
  ],
  speakers:{
    player:{name:"수호자",img:"@@img:face-guardian.jpg@@"},
    samson:{name:"삼손",img:"@@img:face-samson.jpg@@"},
    phil1:{name:"블레셋 군사",img:"@@img:face-philistine.jpg@@"}
  },
  decorate:()=>({ready:Promise.resolve()}),
  onAct:async(a,h)=>{
    if(a.act==="begin"){SAM.cutscene(!0);SAM.ghost(h);SAM.autoplay(h,"samson")}
    if(a.act==="approach")await SAM.walkMany(h,[["phil1",[[2,7],[2,6],[2,5]]],["phil2",[[3,8],[3,7],[3,6]]],["phil3",[[4,7],[4,6],[4,5]]],["phil4",[[5,8],[5,7],[5,6],[5,5]]]],2.6);
    if(a.act==="spirit"){await SAM.glow(h,"samson",1,600);SAM.pulse(h,"samson")}
    if(a.act==="ropes"){SAM.burst(h,[3,3],0xd8c39a,22);await SAM.hop(h,"samson",.25,300)}
    if(a.act==="battle"){
      // 삼손이 한 걸음씩 나아가면 군사들이 밀려나 달아난다
      await SAM.walk(h,"samson",[[3,4]],3);
      for(const [id,away] of [["phil1",[1,11]],["phil2",[3,12]],["phil3",[4,12]],["phil4",[6,11]]]){
        let g=h.npcs[id].group.position,t=[Math.floor(g.z+h.tiles.hz),Math.floor(g.x+h.tiles.hx)];
        SAM.face(h,"samson",t);
        await SAM.hop(h,"samson",.35,240);
        SAM.burst(h,t,0xfff3c8,16);SAM.shake(220,4);
        SAM.flee(h,id,away);await SAM.wait(380)}
      await SAM.wait(900);await SAM.glow(h,"samson",0,900)}
    if(a.act==="thirst"){SAM.face(h,"samson",S1spring);await SAM.wait(300)}
    if(a.act==="spring"){await S1springFx(h);await SAM.walk(h,"samson",[[3,3],[3,2],[4,2]],2);SAM.face(h,"samson",S1spring)}
    if(a.act==="next")await SAM.nextAct("ep2-2.html","2막 · 들릴라의 집","사사기 16장");
  },
  guide:{start:[2,0],tree:[S1spring],walk:[[3,3],[3,4]]},
  intro:[{act:"begin"}],
  spots:[{
    id:"samson",tiles:[[3,3]],
    script:[
      {text:"블레셋 군사들이 묶인 삼손을 보고 소리를 지르며 몰려왔어요.",ref:"사사기 15:14"},
      {act:"approach"},
      {who:"phil1",text:"삼손이 묶였다! 이제 우리 손에 들어왔다!"},
      {text:"여호와의 영이 삼손에게 갑자기 임하시매",ref:"사사기 15:14"},
      {act:"spirit"},
      {text:"그의 팔 위의 밧줄이 불탄 삼과 같이 그의 결박되었던 손에서 떨어진지라",ref:"사사기 15:14"},
      {act:"ropes"},
      {text:"삼손이 나귀의 새 턱뼈를 보고 손을 내밀어 집어 들고",ref:"사사기 15:15"},
      {act:"battle"},
      {text:"여호와의 영이 함께하시니, 수많은 블레셋 군사도 삼손을 당해 내지 못하고 물러갔어요.",ref:"사사기 15:15-16"},
      {act:"thirst"},
      {text:"삼손이 심히 목이 말라 여호와께 부르짖어",ref:"사사기 15:18"},
      {who:"samson",text:"주께서 종의 손을 통하여 이 큰 구원을 베푸셨사오나 내가 이제 목말라 죽어서 할례 받지 못한 자들의 손에 떨어지겠나이다",ref:"사사기 15:18"},
      {act:"spring"},
      {text:"하나님이 레히에서 한 우묵한 곳을 터뜨리시니 거기서 물이 솟아나오는지라 삼손이 그것을 마시고 정신이 회복되어 소생하니",ref:"사사기 15:19"},
      {who:"player",text:"(수호자의 생각) 천 명을 이긴 힘도, 목마를 때 솟은 샘물도 모두 하나님께로부터 왔구나."}
    ],
    after:[{act:"next"}]
  }]
});
