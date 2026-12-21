const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(40000);
  await p.goto((process.env.BASE_URL||'http://127.0.0.1:8020/')+'#/atlas-tour');
  await p.locator('.at-loading').waitFor({state:'hidden'});
  const click=k=>p.locator('[data-at="'+k+'"]').first().evaluate(b=>b.click());
  const snapshot=async n=>p.evaluate(async value=>{
    const range=document.querySelector('.at-play input');
    if(value!=null){range.value=value;range.dispatchEvent(new Event('input'))}
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    const map=document.querySelector('.at-map'),point=map.querySelector('.at-point');
    const stage=document.querySelector('.at-stage').getBoundingClientRect(),ctm=map.getScreenCTM(),r={left:ctm.e,bottom:ctm.f+map.height.baseVal.value,width:map.width.baseVal.value,height:map.height.baseVal.value};
    const m=point.transform.baseVal[0].matrix,tail=map.querySelector('polyline').points;
    return {x:m.e,y:m.f,angle:point.transform.baseVal[1].angle,n:tail.length,
      aligned:Math.hypot(tail[0].x-m.e,tail[0].y-m.f)<.01,
      inside:m.e>11&&m.e<r.width-11&&m.f>11&&m.f<r.height-11,
      size:r.width/stage.width,bottom:stage.bottom-r.bottom,left:r.left-stage.left,
      pos:+range.value};
  },n);
  for(const [width,height,mode,t] of [[320,568,'gut',530],[390,844,'blood',238],[1220,900,'gut',875],[1024,768,'blood',702]]){
   await p.setViewportSize({width,height});await click(mode);
   const a=await snapshot(t),b=await snapshot(t+35);
   assert(Math.hypot(a.x-b.x,a.y-b.y)>4,'movement');
   assert.deepEqual(await snapshot(t),a,'rewind');
   await click('locator');const wide=await snapshot();
   assert.equal(wide.pos,t);assert.notEqual(wide.x,a.x);
   await click('locator');assert.deepEqual(await snapshot(),a,'zoom back');
   for(const m of [a,b,wide,await snapshot(0),await snapshot(1000)]){
    assert(m.aligned&&m.inside&&Number.isFinite(m.angle),JSON.stringify(m));
    assert(m.size>.32&&m.size<.45);assert(Math.abs(m.bottom-8)<1&&Math.abs(m.left-8)<1,JSON.stringify(m));
    assert(m.pos?m.n>1:m.n===1);
   }
   console.log(mode,width,'OK');
  }
  await p.emulateMedia({reducedMotion:'no-preference'});
  await click('blood');await p.waitForFunction(()=>+document.querySelector('.at-play input').value>28);
  await click('play');const paused=await snapshot();assert.deepEqual(await snapshot(),paused);
  await click('whole');await p.locator('.at-map').waitFor({state:'detached'});
  assert(await p.locator('[data-at=locator]').isHidden());assert.deepEqual(errors,[]);
  console.log('OK locator, rewind, start/end, overview, pause and exit');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
