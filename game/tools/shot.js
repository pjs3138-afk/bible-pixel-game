// usage: node shot.js file.html out.png [query] [steps-json]
const {chromium}=require('playwright');
(async()=>{
 const [,,file,out,q='',steps='[]']=process.argv;
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1536,height:1024}});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await pg.goto('file://'+file+q);await pg.waitForTimeout(2500);
 for(const st of JSON.parse(steps)){
   if(st.key){await pg.keyboard.press(st.key)}
   if(st.eval){const r=await pg.evaluate(st.eval);if(r!==undefined)console.log('eval:',JSON.stringify(r))}
   if(st.wait)await pg.waitForTimeout(st.wait);
   if(st.shot)await pg.screenshot({path:st.shot});
 }
 await pg.screenshot({path:out});console.log('errors:',errs);await b.close();
})();
