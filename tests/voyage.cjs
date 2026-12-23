const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}});
 p.setDefaultTimeout(10000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.goto(process.env.BASE_URL||'http://localhost:8020/');
 const btn=k=>p.locator('[data-trip="'+k+'"]');
 const title=()=>p.locator('.vt h2').innerText();
 const screenshot=async key=>{if(process.env.SHOTS)await p.screenshot({path:'/tmp/'+key+'.png'})};
 await btn(0).waitFor();
 await screenshot('start');
 await btn(0).hover();
 // The SVG is replaced during painting. Read the live beacon in the same frame.
 const rect=await (await p.waitForFunction(()=>{
   const r=document.querySelector('.vt-beacon')?.getBoundingClientRect();
   return r&&r.width>0&&r.height>0&&r.toJSON();
 })).jsonValue();
 await p.mouse.down();
 await p.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2,{steps:15});
 await p.mouse.up();
 await btn('go1').waitFor();
 for(let k=0;k<4;k++){
   if(k)await btn(k).press('Enter');
   const n=k===3?12:6;
   const first=await title();
   await btn('go3').click();
   assert.equal(await title(),first);
   assert(await btn('go1').evaluate(el=>el.matches(':focus')));
   for(let j=1;j<=n;j++){
     await btn('go'+j).press('Enter');
     if(j===3){
       const t=await title();
       await p.reload();
       assert.equal(await title(),t);
       await screenshot('step'+k);
     }
     const target=await p.locator('.vt-atlas').getAttribute('href');
     assert.match(target,/^#\/atlas-tour\/[a-z]+$/);
     assert(!target.endsWith('/null')&&!target.endsWith('/undefined'));
     if(k===3)assert.match(await p.locator('.vt-cell').textContent(),j>=3&&j<9?/O₂ ●●●●/:/O₂ ●●●○/);
     if(k===3)assert.equal(await p.locator('.vt-cell b:not(.vt-drop)').count(),+(j>=3&&j<9));
   }
   if(k===3)assert.equal(await title(),first);
   await btn('again').click();
   assert.equal(await title(),first);
   await btn('stop').click();
 }
 for(const [width,height] of [[320,568],[390,844],[667,375],[768,1024],[1024,768],[1366,768]]){
   await p.setViewportSize({width,height});
   await screenshot('view'+width);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert((await btn(3).boundingBox()).height>=48);
   await btn(1).click();
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await btn('stop').click();
 }
 await p.locator('a[href="#/menu"]').first().click();
 await p.locator('[data-act="learn-band"]').first().click();
 await p.locator('a[href="#/home"]').first().click();
 await btn(0).waitFor();
 assert.deepEqual(errors,[]);
 console.log('OK drag, 4 routes, retry, keyboard, reload, oxygen, replay, six sizes, menu');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
