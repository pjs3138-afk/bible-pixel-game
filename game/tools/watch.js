// node watch.js file.html prefix seconds [choices...]
const {chromium}=require('playwright');
(async()=>{
 const [,,file,pre,secs,...ch]=process.argv;const choices=ch.map(Number);
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1536,height:1024}});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await pg.goto('file://'+file);await pg.waitForTimeout(1500);await pg.keyboard.press('Enter');
 let n=0;const t0=Date.now();const name=file.split('/').pop();
 while(Date.now()-t0<secs*1000){
  await pg.waitForTimeout(800);
  if(!pg.url().endsWith(name)){console.log('navigated',pg.url());break}
  const st=await pg.evaluate(()=>{const vis=e=>e.offsetParent!==null&&!e.closest('[hidden]');
    return{opts:[...document.querySelectorAll('ol.opts li')].filter(vis).length,ended:document.body.classList.contains('tx-ended'),
    txt:[...document.querySelectorAll('.talk .line')].filter(vis).map(e=>e.textContent).join('|')}}).catch(()=>null);
  if(!st)break;
  await pg.screenshot({path:`${pre}-${String(++n).padStart(2,'0')}.png`});
  console.log(n,st.opts?'[choice]':'',st.txt.slice(0,40));
  if(st.ended)break;
  if(st.opts){const k=choices.length?choices.shift():0;await pg.evaluate(k=>{const vis=e=>e.offsetParent!==null&&!e.closest('[hidden]');const o=[...document.querySelectorAll('ol.opts li')].filter(vis);(o[k]||o[0]).click()},k);continue}
  if(st.txt)await pg.keyboard.press('Enter');
 }
 console.log('errors:',errs);await b.close();
})();
