const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1536,height:1024}});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file:///tmp/demo3/ep2-1.html');
 for(let act=1;act<=3;act++){
  await pg.waitForTimeout(1500);await pg.keyboard.press('Enter');
  const name=pg.url().split('/').pop();console.log('act',act,name);
  for(let i=0;i<90;i++){await pg.waitForTimeout(700);
   if(!pg.url().endsWith(name))break;
   const st=await pg.evaluate(()=>{const vis=e=>e.offsetParent!==null&&!e.closest('[hidden]');return{opts:[...document.querySelectorAll('ol.opts li')].filter(vis).length,ended:document.body.classList.contains('tx-ended'),busy:document.body.classList.contains('talking'),txt:[...document.querySelectorAll('.talk .line')].filter(vis).length}}).catch(()=>null);
   if(!st)continue;
   if(st.ended){await pg.screenshot({path:'/tmp/w/chain-end.png'});console.log('lesson shown');break}
   if(st.opts){await pg.evaluate(()=>{const vis=e=>e.offsetParent!==null&&!e.closest('[hidden]');[...document.querySelectorAll('ol.opts li')].filter(vis)[1].click()});continue}
   if(st.txt)await pg.keyboard.press('Enter');
   else if(act===3&&!st.busy&&i>5){const [x,y]=await pg.evaluate(()=>__play.project(2,4));await pg.mouse.click(x,y-40)}
  }
  if(act===2)await pg.screenshot({path:'/tmp/w/chain-a2.png'});
 }
 console.log('errors',errs);await b.close();
})();
