const {launch,base}=require('./atlas-harness.cjs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await launch();
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.setDefaultTimeout(90000);
 await p.route('**/atlas-lab.js',async r=>{
  const response=await r.fetch();
  const body=(await response.text())
   .replace('renderer.render(scene,cam);\n  }\n }','renderer.render(scene,cam);window.peak={...renderer.info.memory};\n  }\n }')
   .replace('renderer.dispose();','window.samples.push([window.peak,{...renderer.info.memory}]);window.peak=null;renderer.dispose();');
  await r.fulfill({response,body});
 });
 await p.goto(base+'#/home');
 await p.evaluate(()=>window.samples=[]);
 const click=selector=>p.locator(selector).first().evaluate(e=>e.click());
 const press=key=>click('[data-trip="'+key+'"]');
 const ready=async()=>{
   await p.locator('.at-loading').waitFor({state:'attached'});
   await p.locator('.at-loading').waitFor({state:'hidden'});
 };
 const layout=async()=>{
  const issues=await p.evaluate(()=>{
   const problems=[];
   if(document.documentElement.scrollWidth>innerWidth)problems.push('document overflow');
   for(const group of ['.at-tabs','.at-organs','.at-stops','.at-lead','.at-zoom','.vt-choices','.vt-food','.vt-panel','.vt-cell']){
    const elements=[...document.querySelectorAll(group+' > *')].filter(el=>el.getBoundingClientRect().width&&el.textContent.trim());
    for(const [i,el] of elements.entries()){
     const r=el.getBoundingClientRect();
     if(el.scrollWidth>el.clientWidth+1&&el.clientWidth)problems.push(group+' overflow '+el.textContent.slice(0,12));
     for(const prev of elements.slice(0,i)){
      const a=prev.getBoundingClientRect();
      if(Math.min(a.right,r.right)-Math.max(a.left,r.left)>1&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>1)
       problems.push(group+' overlap '+prev.tagName+' / '+el.tagName);
     }
    }
   }
   return problems;
  });
  assert.deepEqual(issues,[],p.viewportSize().width+' '+p.url()+' '+issues.join('; '));
 };
 for(let i=0;i<20;i++){
  await p.locator('.vt-pick').first().waitFor();
  if(i===4)await p.setViewportSize({width:320,height:568});
  if(i<4){
   const [width,height]=[[320,568],[390,844],[768,1024],[1440,900]][i];
   await p.setViewportSize({width,height});await layout();
   assert(await p.evaluate(()=>document.querySelector('.go-atlas').getBoundingClientRect().top>=document.querySelector('.vt-food').getBoundingClientRect().bottom));
  }
  await click('a[href="#/atlas-tour"]');await ready();await p.waitForFunction(()=>window.peak?.geometries>0);
  if(i<4){
   await layout();assert(await p.locator('.at-organs rt').count()>0);
   for(const key of ['gut','blood']){
    await click('[data-at="'+key+'"]');await layout();
    assert(await p.locator('.at-stops rt').count()>0);
   }
  }
  await click('.at-tabs a');
  await p.waitForFunction(()=>location.hash==='#/home'&&document.querySelector('.vt-pick')?.offsetWidth>0);
  console.log('Atlas round trip',i+1);
 }
 const samples=await p.evaluate(()=>window.samples);console.log('Memory',samples);
 assert.equal(samples.length,20);
 for(const [peak,released] of samples){
  assert(peak.geometries>0&&peak.textures>0);
  assert.deepEqual(released,{geometries:0,textures:0});
 }
 for(const item of samples.slice(5))assert.deepEqual(item,samples[4]);
 for(const [kind,id] of [[0,'small'],[3,'lungs']]){
  await press(kind);
  const sequence=kind===0?['mouth','gullet','stomach','small','large','large','large']:
   ['heart','heart','vessels','lungs','vessels','heart','heart','vessels','vessels','vessels','vessels','vessels','heart'];
  for(const [i,path] of sequence.entries()){
   if(i)await press('go'+i);
   assert.equal(await p.locator('.vt-atlas').getAttribute('href'),'#/atlas-tour/'+path);
   if(i===3){
    const trip=()=>p.evaluate(()=>KE.read(localStorage).data.trip);
    const before=await trip();assert.equal(before.kind,kind);assert.equal(before.step,3);
    const heading=await p.locator('.vt h2').textContent();
    await click('.vt-atlas');await ready();
    assert.equal(await p.locator('[data-at="organ-'+id+'"]').getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('.at-tabs a').innerText(),'旅にもどる');
    assert(await p.locator('.at-lead h2 rt').count()>0);
    await click('.at-tabs a');await p.locator('.vt-atlas').waitFor();
    assert.deepEqual(await trip(),before);assert.equal(await p.locator('.vt h2').textContent(),heading);
   }
   if(i===3||i===9)for(const width of [320,390,768,1440]){
    await p.setViewportSize({width,height:844});await layout();
   }
  }
  await press('stop');
 }
 assert.deepEqual(errors,[]);
 console.log('OK 20 round trips, 4 widths, all destinations, bread / lung resume, ruby');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
