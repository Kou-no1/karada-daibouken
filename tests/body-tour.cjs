const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1220,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000);
 const base=process.env.BASE_URL||'http://127.0.0.1:8020/';
 const test=async key=>p.locator('[data-at="'+key+'"]').first().evaluate(b=>b.click());
 await p.goto(base+'#/atlas-tour');
 await p.locator('.at-loading').waitFor({state:'hidden'});
 for(const id of ['back','reset','left','right','plus','plus','minus','reset','layer-nerves','layer-lungs','layer-stomach','layer-all'])await test(id);
 for(const screen of ['whole','gut','blood']){
   await test(screen);
   const factor=p.locator('.at-zoom span');
   await test('plus');await test('plus');assert.equal(await factor.innerText(),'150%');
   await test('minus');assert.equal(await factor.innerText(),'125%');
   await test('fit');assert.equal(await factor.innerText(),'100%');
   await test('detail');await test('detail');
 }
 await test('whole');
 const organs=await p.locator('.at-organs button').evaluateAll(ns=>ns.map(n=>[n.dataset.at,n.textContent]));
 assert.equal(organs.length,26);
 for(const [k,label] of organs){
  await test(k);
  assert.equal(await p.locator('.at-lead h2').textContent(),label);
  if(k==='organ-gullet')assert.equal(await p.locator('.at-lead h2 rt').innerText(),'しょくどう');
  if(k==='organ-pituitary')assert((await p.locator('.at-lead p rt').allTextContents()).includes('けつえきちゅう'));
  if(k!=='organ-bones')await test('play');
 }
 for(const k of ['gut','blood']){
  await test('whole');await test(k);
  assert.equal(await p.locator('.at-stops button').count(),k==='gut'?6:8);
  for(const btn of await p.locator('.at-stops button').all()){
   await btn.click();assert.equal(await p.locator('.at-lead h2').textContent(),await btn.textContent());
  }
  await p.locator('.at-play input').press('Home');await p.locator('.at-play input').press('End');
 }
 await p.emulateMedia({reducedMotion:'no-preference'});await test('gut');await p.waitForFunction(()=>Number(document.querySelector('.at-play input').value)>0,null,{timeout:20000});await test('play');
 assert(+(await p.locator('.at-play input').inputValue())>0);
 await test('whole');
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1366,768]]){
   await p.setViewportSize({width,height});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
 }
 await p.locator('.at-tabs a').click();await p.locator('.vt-pick').first().waitFor();
 if(!base.startsWith('file:')){
  await p.goto(base+'#/atlas/ex-kidney');
  await p.locator('.go-atlas').first().click();
  await p.locator('.at-loading').waitFor({state:'hidden'});
  assert.equal(await p.locator('.at-lead h2').evaluate(el=>{
   const copy=el.cloneNode(true);copy.querySelectorAll('rt').forEach(r=>r.remove());return copy.textContent;
  }),'腎臓');
 }
 assert.deepEqual(errors,[]);
 console.log('OK 26 organ views, 14 stations, play/pause, layers, motion, navigation, five sizes');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
