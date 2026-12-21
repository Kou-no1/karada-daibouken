const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 for(const fallback of [false,true]){
  const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  if(fallback)await p.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:8020/');
  const view=key=>p.locator('[data-view="'+key+'"]');
  const btn=key=>p.locator('[data-trip="'+key+'"]');
  if(!fallback)await p.getByText('3D 模型',{exact:true}).waitFor();
  else await view('left').waitFor({state:'hidden'});
  await btn(0).tap();
  const tapLabel=async t=>{
    const b=await p.getByText(t,{exact:true}).filter({visible:true}).first().boundingBox();
    await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
  };
  await tapLabel('食道');await btn('go2').waitFor();
  await tapLabel('胃');await btn('go3').waitFor();
  const xy=()=>p.locator('.vt-beacon').evaluate(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')]);
  const start=await xy();
  if(!fallback){
    await view('left').tap();assert.notDeepEqual(await xy(),start);
    await view('reset').tap();assert.deepEqual(await xy(),start);
  }
  await view('plus').tap();
  const size=await p.locator('.vx-screen').boundingBox();
  const pos=await xy();
  assert(Math.abs(pos[0]-size.width/2)<1&&Math.abs(pos[1]-size.height/2)<1);
  await view('reset').tap();
  const range=p.locator('.vx-time input');
  await range.press('Home');assert.equal(await range.inputValue(),'0');
  await range.press('End');assert.deepEqual(await xy(),start);
  await btn('go3').tap();await btn('go4').tap();await btn('go5').tap();await btn('go6').tap();
  await btn('stop').tap();await btn(3).tap();
  for(let i=1;i<=12;i++)await btn('go'+i).tap();
  assert.deepEqual(errors,[]);console.log('OK',fallback?'2D fallback':'WebGL2','touch, zoom, reset, scrub, digestive and blood');
  await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
