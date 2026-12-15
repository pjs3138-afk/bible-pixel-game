// OVERRIDE
// 에피소드 2: 삼손과 들릴라 (사사기 16:4-20). 교훈 문장은 Claude 초안이며 목회자 검토용이다.
var E2map="@@img:map.png@@";
var E2samson="@@img:samson-sheet.png@@";
var E2delilah="@@img:delilah-sheet.png@@";
var E2phil="@@img:philistine-sheet.png@@";
globalThis.__episodeOverride=wf({
  map:E2map,
  sheets:{
    player:{sheet:E2samson,w:65,h:110},
    delilah:{sheet:E2delilah,w:81,h:110},
    phil1:{sheet:E2phil,w:65,h:110},
    phil2:{sheet:E2phil,w:65,h:110}
  },
  zoom:1.4,
  // 임시 맵에서는 물 효과가 칸 색을 물로 잘못 읽어서 끈다. GPT 맵을 넣으면 water:!0으로 바꾼다.
  fx:{water:!1,rays:!0},
  opening:{
    title:"힘의 비밀",
    verse:"들릴라가 삼손에게 말하되 청하건대 당신의 큰 힘이 무엇으로 말미암아 생기며 어떻게 하면 능히 당신을 결박하여 굴복하게 할 수 있을는지 내게 말하라 하니",
    verseRef:"사사기 16:6",
    situation:"삼손은 태어나기 전부터 하나님께 바쳐진 나실인이었어요(삿 13:5). 여호와의 영이 임하시면 맨손으로 사자를 찢을 만큼 힘이 셌지요(삿 14:6). 블레셋 방백들은 들릴라에게 은을 주겠다며 그 힘의 비밀을 알아내라고 했어요(삿 16:5). 들릴라는 세 번 물었고, 삼손은 세 번 다 거짓으로 둘러댔어요.",
    stage:"STAGE 2",
    goal:"들릴라에게 가서 이야기를 들어 보세요"
  },
  lesson:{
    kicker:"사사기 16:4-20 돌아보기",
    title:"하나님과의 약속을 가볍게 여기지 않기",
    resultFirst:"삼손의 힘이 하나님께로부터 왔다는 것을 바로 찾았어요. 그러나 삼손은 날마다 조르는 들릴라에게 결국 마음을 다 털어놓았고, 여호와께서 자기를 떠나신 줄도 깨닫지 못했어요(16:20).",
    resultRetry:"{n}번째에 삼손의 힘이 하나님께로부터 왔다는 것을 찾았어요. 그러나 삼손은 날마다 조르는 들릴라에게 결국 마음을 다 털어놓았고, 여호와께서 자기를 떠나신 줄도 깨닫지 못했어요(16:20).",
    explain:"삼손의 힘은 머리카락이 아니라 하나님께 있었어요. 긴 머리는 하나님께 구별되었다는 약속(나실인 서원)의 표시였지요. 들릴라가 세 번이나 자기를 블레셋 사람에게 넘기려 했는데도 삼손은 그 자리를 떠나지 않았어요. 위험한 자리에 계속 머물자, 결국 하나님과의 약속까지 내주고 말았어요.",
    moral:"하나님이 주신 힘과 약속을 소중히 지켜요. 유혹이 되풀이되는 자리라면 버티기보다 떠나는 것이 지혜예요.",
    verse:"모든 지킬 만한 것 중에 더욱 네 마음을 지키라 생명의 근원이 이에서 남이니라",
    verseRef:"잠언 4:23",
    next:"사사기 16:28 삼손의 마지막 기도"
  }
});

// EPISODE
var E2fSamson="@@img:face-samson.jpg@@";
var E2fDelilah="@@img:face-delilah.jpg@@";
var E2fPhil="@@img:face-philistine.jpg@@";
// 10x6 board. Rows 0-1 back: left = vine terrace (level 2), right = Delilah's house (level 5 block).
// Rows 2-5: courtyard (level 1). Front-left corner: the brook of Sorek.
var E2levels=[
  [2,2,2,2,2,5,5,5,5,5],
  [2,2,2,2,2,5,5,5,5,5],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1]];
var E2types=["gggggddddd","gggggddddd","ddddddpddd","dpppppppdd","wwpddddddd","wwdddddddd"].map(s=>s.split(""));
var E2props=[[2,2],[2,9]]; // loom, water jars
var E2high=[];E2levels.forEach((r,i)=>r.forEach((v,j)=>{v>=2&&E2high.push([i,j])}));
Object.assign(hx,{d:"마당",p:"돌길",w:"시냇물",g:"포도밭"});
globalThis.__turnOrder=["player","delilah","phil1"];
qg({
  chapter:{book:"사사기 16장",place:"소렉 골짜기"},
  map:{levels:E2levels,types:E2types,step:.5},
  backdrop:{src:E2map,spriteScale:1,frame:{halfW:8.55,top:6.156,bottom:-6.954}},
  blocked:[...E2props,...E2high],
  player:{sheet:E2samson,frames:5,rows:3,walkRows:[1,0,2,0],aspect:65/110,height:1.3,start:[4,2],yaw:-Math.PI/4+.9},
  npcs:[
    {id:"delilah",sheet:E2delilah,frames:5,rows:3,walkRows:[1,0,2,0],aspect:81/110,height:1.24,tile:[2,6],yaw:-Math.PI/4+.9+Math.PI},
    {id:"phil1",sheet:E2phil,frames:5,rows:3,walkRows:[1,0,2,0],aspect:65/110,height:1.3,tile:[2,8],yaw:-Math.PI/4+.9+Math.PI},
    {id:"phil2",sheet:E2phil,frames:5,rows:3,walkRows:[1,0,2,0],aspect:65/110,height:1.3,tile:[3,8],yaw:-Math.PI/4+.9+Math.PI}
  ],
  speakers:{
    player:{name:"삼손",img:E2fSamson},
    delilah:{name:"들릴라",img:E2fDelilah},
    phil1:{name:"블레셋 사람",img:E2fPhil}
  },
  decorate:()=>({ready:Promise.resolve()}),
  onAct:async(a,h)=>{
    if(a.act==="hidePhil"){for(let id of["phil1","phil2"])h.npcs[id].group.visible=!1}
    if(a.act==="appear"){
      for(let id of["phil1","phil2"]){let g=h.npcs[id].group;g.visible=!0;g.position.y+=2;
        let y0=g.position.y-2,t0=performance.now();
        await new Promise(r=>{(function f(){let k=Math.min(1,(performance.now()-t0)/350);g.position.y=y0+2*(1-k)*(1-k);k<1?requestAnimationFrame(f):r()})()})}
    }
    if(a.act==="haircut"){
      // 머리를 민 삼손: sheet가 있으면 바꾸고, 없으면 잠깐 화면을 어둡게 해 시간 경과를 보여 준다
      let v=document.createElement("div");Object.assign(v.style,{position:"fixed",inset:0,background:"#000",opacity:0,transition:"opacity .6s",zIndex:5,pointerEvents:"none"});
      document.body.append(v);await new Promise(r=>requestAnimationFrame(r));v.style.opacity=.85;
      await new Promise(r=>setTimeout(r,900));
      if(globalThis.E2shaved){let m=h.player.quad.material;m.map.image.src=globalThis.E2shaved}
      v.style.opacity=0;await new Promise(r=>setTimeout(r,650));v.remove()
    }
  },
  guide:{start:[4,2],tree:[[2,6]],walk:[[3,1],[3,2],[3,3],[3,4],[3,5],[3,6],[3,7],[2,7]],
    marks:[{tiles:E2props,color:0xb06030},{tiles:[[2,8],[3,8]],color:0x8a5cc0}]},
  intro:[
    {text:"그 후에 삼손이 소렉 골짜기의 들릴라라 이름하는 여인을 사랑하매",ref:"사사기 16:4"},
    {act:"hidePhil"},
    {hint:"들릴라에게 가 보세요 (칸을 누르면 이동)"}
  ],
  spots:[{
    id:"delilah",tiles:[[2,6]],stand:[[3,6],[2,5],[2,7]],
    script:[
      {who:"delilah",text:"당신의 마음이 내게 있지 아니하면서 당신이 어찌 나를 사랑한다 하느냐 당신이 이로써 세 번이나 나를 희롱하고 당신의 큰 힘이 무엇으로 말미암아 생기는지를 내게 말하지 아니하였도다",ref:"사사기 16:15"},
      {text:"날마다 그 말로 그를 재촉하여 조르매 삼손의 마음이 번뇌하여 죽을 지경이라",ref:"사사기 16:16"},
      {choice:{who:"player",prompt:"삼손의 큰 힘은 정말 어디에서 왔을까?",options:[
        {text:"머리카락 속에 신비한 힘이 숨어 있었다.",reply:[{text:"긴 머리는 힘이 나오는 곳이 아니라, 하나님께 구별된 사람이라는 약속(나실인 서원)의 표시였어요. 다시 생각해 볼까요?",ref:"민수기 6:5"}]},
        {text:"하나님께 바쳐진 나실인으로, 여호와의 영이 그에게 임하셨기 때문이다.",ref:"사사기 13:5, 14:6",correct:!0,reply:[{text:"맞아요! 삼손의 힘은 하나님이 주신 것이었어요. 긴 머리는 하나님과의 약속을 지키고 있다는 표시였지요.",ref:"사사기 14:6"}]},
        {text:"타고난 몸이 남달리 크고 튼튼했다.",reply:[{text:"성경은 삼손의 몸집을 말하지 않아요. 큰 힘을 낼 때마다 \"여호와의 영이 임하셨다\"고 기록해요. 다시 골라 볼까요?",ref:"사사기 14:6, 15:14"}]}
      ]}},
      {who:"player",text:"내 머리에는 삭도를 대지 아니하였나니 이는 내가 모태에서부터 하나님의 나실인이 되었음이라 만일 내 머리가 밀리면 내 힘이 내게서 떠나고 나는 약해져서 다른 사람과 같으리라",ref:"사사기 16:17"},
      {text:"삼손은 결국 하나님과의 약속을 지켜 온 비밀을 다 털어놓고 말았어요."},
      {text:"들릴라는 삼손을 자기 무릎에 잠들게 하고, 사람을 불러 그의 머리털 일곱 가닥을 밀었어요.",ref:"사사기 16:19"},
      {act:"haircut"},
      {who:"delilah",text:"삼손이여 블레셋 사람들이 당신에게 들이닥쳤느니라",ref:"사사기 16:20"},
      {act:"appear"},
      {who:"player",text:"내가 전과 같이 나가서 몸을 떨치리라",ref:"사사기 16:20"},
      {text:"그러나 여호와께서 이미 자기를 떠나신 줄을 깨닫지 못하였더라",ref:"사사기 16:20"}
    ],
    after:[{hint:""},{end:"에피소드 끝"}]
  }]
});
