const {launch,base}=require('./atlas-harness.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await launch();
 try{
  const page=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
  const requests=[],errors=[];
  page.setDefaultTimeout(90000);
  page.on('request',r=>requests.push(r.url()));
  page.on('pageerror',e=>errors.push(e.message));
  const ready=()=>page.locator('.at-loading').waitFor({state:'hidden'});
  const button=key=>page.locator('[data-at="'+key+'"]');
  const label=text=>page.waitForFunction(t=>document.querySelector('.at-labels')?.textContent.includes(t),text);
  await page.goto(base+'#/atlas-tour');
  await ready();
  assert(!requests.some(url=>url.includes('bp3d-')));
  await page.goto(base+'#/atlas-tour/muscle');
  await label('二頭筋');
  assert(requests.some(url=>url.endsWith('bp3d-arm-data.js')));
  assert(!requests.some(url=>url.includes('knee')));
  await button('leg').click();
  await label('うら');
  assert(requests.some(url=>url.endsWith('knee.bin')));
  assert.match(await page.locator('.at-arm-credit').innerText(),/CC Attribution/);
  const range=page.locator('.at-play input');
  assert.match(await range.getAttribute('aria-label'),/ひざ/);
  await button('play').click();
  assert.equal(await range.inputValue(),'10');
  await range.evaluate(e=>{e.value=130;e.dispatchEvent(new Event('input',{bubbles:true}))});
  await button('compare').click();
  assert(await page.locator('.at-reference-key').isVisible());
  fs.mkdirSync('qa-artifacts',{recursive:true});
  for(const width of [1366,390]){
   await page.setViewportSize({width,height:width===390?844:900});
   await page.locator('.at').scrollIntoViewIfNeeded();
   await page.waitForTimeout(650);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.locator('.at-grid').screenshot({path:'qa-artifacts/knee-'+width+'.png'});
  }
  await button('bone-only').click();
  assert(await button('compare').isDisabled());
  await button('arm').click();
  await label('二頭筋');
  assert.equal(await range.inputValue(),'0');
  assert.deepEqual(errors,[]);
  console.log('OK direct arm, deferred models, knee motion, reference, bones, return');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
