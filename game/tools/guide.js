// node guide.js in.html out.png [plain]  -> layout guide cropped to the backdrop frame (1536x1024)
const {chromium}=require('playwright');
(async()=>{
 const [,,file,out,plain]=process.argv;
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1536,height:1024}});
 if(plain)await pg.addInitScript(()=>{window.__plainGuide=1});
 await pg.goto('file://'+file+'?guide=1');await pg.waitForFunction(()=>window.__guideReady);
 await pg.addStyleTag({content:plain?'html,body{background:transparent !important}':'html,body{background:#fff !important}'});
 await pg.waitForTimeout(200);
 const rect=await pg.evaluate(()=>window.__guideRect);
 await pg.screenshot({path:out,clip:rect,omitBackground:!!plain});
 await b.close();
})();
