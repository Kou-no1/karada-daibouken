// Exercise a real service worker replacement on a disposable local origin.
const {launch}=require('./atlas-harness.cjs'),assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
// Await the result of each asynchronous service worker query.
async function waitWorker(page,test,arg){
 const deadline=Date.now()+120000;
 while(Date.now()<deadline){
  if(await page.evaluate(test,arg))return;
  await new Promise(resolve=>setTimeout(resolve,150));
 }
 throw Error('Service worker did not reach the expected state');
}
(async()=>{
 const browser=await launch();
 let root=path.resolve(process.env.KARADA_BASELINE_ROOT||'../stage14');
 const types={'.js':'text/javascript','.css':'text/css','.html':'text/html','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
 const server=http.createServer(async(req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname;
  if(name==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<link rel="icon" href="data:,">');return}
  const file=path.resolve(root,name.slice('/app/'.length)||'index.html');
  try{
   if(!name.startsWith('/app/')||!file.startsWith(root+path.sep))throw Error();
   const data=await fs.readFile(file);
   res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
   res.end(data);
  }catch{res.writeHead(404);res.end()}
 });
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port,base=origin+'/app/';
  const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:390,height:844}});
  context.setDefaultTimeout(60000);
  const errors=[];context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  const probe=await context.newPage();await probe.goto(origin);
  const old=await context.newPage();await old.goto(base);
  await old.evaluate(()=>navigator.serviceWorker.ready.then(r=>r.scope));
  await old.reload();
  await old.waitForFunction(()=>navigator.serviceWorker.controller);
  const cached=(p,v)=>p.evaluate(async v=>(await caches.keys()).some(n=>n.endsWith('-v1.1.0-rc.'+v)),v);
  assert(await cached(old,14));
  for(const key of [0,'go1','go2','go3'])await old.locator('[data-trip="'+key+'"]').evaluate(e=>e.click());
  const snapshot=p=>p.evaluate(()=>({storage:{...localStorage},trip:KE.read(localStorage).data.trip,seen:KE.read(localStorage).data.viewedIds}));
  const saved=await snapshot(old);
  assert.equal(saved.trip.step,3);assert(saved.seen.includes('digest-small-intestine'));
  root=path.resolve(process.env.KARADA_APP_ROOT||'_site');
  await old.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});
  await waitWorker(old,async()=>(await navigator.serviceWorker.getRegistration()).waiting?.state==='installed');
  assert(await cached(old,18)&&await cached(old,14));
  await old.close();
  await waitWorker(probe,async url=>{
   const r=await navigator.serviceWorker.getRegistration(url);
   return r.active?.state==='activated'&&!r.waiting&&!(await caches.keys()).some(k=>k.endsWith('-v1.1.0-rc.14'));
  },base);
  const updated=await context.newPage();
  await updated.goto(base);
  const status=await updated.evaluate(()=>new Promise(resolve=>{
   const channel=new MessageChannel();channel.port1.onmessage=e=>resolve(e.data);
   navigator.serviceWorker.controller.postMessage({type:'KD_CACHE_STATUS'},[channel.port2]);
  }));
  console.log('Active worker',status.version,status.present);
  assert.equal(status.version,'v1.1.0-rc.18');assert.equal(status.invalid+status.missing,0);
  assert(await cached(updated,18));assert.deepEqual(await snapshot(updated),saved);
  await updated.locator('.vt-atlas').waitFor();
  await updated.close();await probe.close();await context.setOffline(true);
  const offline=await context.newPage(),response=await offline.goto(base);
  assert(response.fromServiceWorker()&&response.ok());
  await offline.locator('.vt-atlas').waitFor();
  assert.deepEqual(await snapshot(offline),saved);assert.deepEqual(errors,[]);
  // New model must be available without contacting the model provider.
  await offline.locator('.vt-atlas').click();
  await offline.locator('.at-loading').waitFor({state:'hidden'});
  await offline.locator('[data-at=organ-muscle]').click();
  await offline.waitForFunction(()=>document.querySelector('.at-labels')?.textContent.includes('二頭筋'));
  await offline.locator('.at-play input').evaluate(e=>{e.value=90;e.dispatchEvent(new Event('input',{bubbles:true}))});
  assert.equal(await offline.locator('.at-play output').textContent(),'90°');
  await offline.locator('[data-at=compare]').click();
  assert(await offline.locator('.at-reference-key').isVisible());
  assert.match(await offline.locator('.at-arm-credit').innerText(),/CC Attribution 4.0/);
  await offline.locator("[data-at=leg]").click();
  await offline.waitForFunction(()=>document.querySelector(".at-labels")?.textContent.includes("うら"));
  await offline.locator("[data-at=play]").click();
  assert.equal(await offline.locator(".at-play input").inputValue(),"10");
  await offline.locator('.at-tabs a').click();
  await offline.locator('.vt-atlas').waitFor();
  assert.deepEqual(await snapshot(offline),saved);assert.deepEqual(errors,[]);
  console.log('OK RC14 → RC18, offline restart and BP3D arm, learning history and storage unchanged');
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
