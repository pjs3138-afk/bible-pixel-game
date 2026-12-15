// node play.js file.html outprefix '[["walk",[3,3]],["talk",{"choices":[1]}], ...]'
// talk: advances dialogue until the script ends, answering choices with given option indexes
const {chromium}=require('playwright');
(async()=>{
 const [,,file,pre,plan]=process.argv;
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1536,height:1024}});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await pg.goto('file://'+file);await pg.waitForTimeout(1500);
 let shot=0;const snap=async(tag)=>{const p=`${pre}-${String(++shot).padStart(2,'0')}-${tag}.png`;await pg.screenshot({path:p});console.log('shot',p)};
 await snap('opening');
 await pg.keyboard.press('Enter');await pg.waitForTimeout(1500);
 for(const [op,arg] of JSON.parse(plan)){
  if(op==='walk'){await pg.evaluate(t=>__play.walkTo(t),arg);await pg.waitForTimeout(3500);await snap('walk')}
  if(op==='talk'){
    const choices=[...(arg.choices||[])];let lines=0;
    for(let i=0;i<80;i++){
      await pg.waitForTimeout(450);
      const st=await pg.evaluate(()=>{
        const vis=e=>e&&e.offsetParent!==null&&!e.closest('[hidden]');
        const opts=[...document.querySelectorAll('ol.opts li')].filter(vis);
        const busy=document.body.classList.contains('talking');
        const ended=document.body.classList.contains('tx-ended');
        const txt=[...document.querySelectorAll('.talk .line')].filter(vis).map(e=>e.textContent).join('|');
        return {n:opts.length,busy,ended,txt}});
      if(st.ended){await pg.waitForTimeout(800);await snap('lesson');break}
      if(st.n){const k=choices.length?choices[0]:0;await snap('choice');
        await pg.evaluate(k=>{const vis=e=>e.offsetParent!==null&&!e.closest('[hidden]');const o=[...document.querySelectorAll('ol.opts li')].filter(vis);(o[k]||o[0]).click()},k);await pg.waitForTimeout(1200);
        choices.shift();continue}
      if(!st.busy&&!st.txt){break}
      if(arg.shotEvery&&lines%arg.shotEvery===0)await snap('line');
      lines++;await pg.keyboard.press('Enter');
    }
    await pg.waitForTimeout(800);await snap('after');
  }
 }
 console.log('errors:',errs);await b.close();
})();
