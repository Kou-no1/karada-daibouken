const {launch,fixture,base}=require('./atlas-harness.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await launch();
 try{
 const {p,close}=await fixture(browser,base,{width:480,height:480});
 const result=await p.evaluate(async()=>{
  const T=await import('./src/three/vendor/three.module.min.js'),{renderer,body}=api;
  const budget=()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
  const stats=[],pictures=[],arm=[];
  shot();const baseline=budget();
  const initial=body.groups.heart.children.find(o=>o.userData.chamber==='ventricle').scale.x;
  const lung=body.groups.lungs.children[0],diaphragm=body.groups.diaphragm.children[0],ls=lung.scale.y,dy=diaphragm.position.y;
  const motion=[];
  for(const sec of [0,.425,.85,1.7,2.55,3.4]){
   const image=shot({id:'all',seconds:sec,t:(sec/3.4)%1,allMotion:true});
   pictures.push({name:'全身 '+sec.toFixed(3)+' 秒',url:image.canvas.toDataURL('image/jpeg',.93)});
   motion.push({sec,heart:body.groups.heart.children.find(o=>o.userData.chamber==='ventricle').scale.x,lung:lung.scale.y,diaphragm:diaphragm.position.y,dots:Array.from(api.bloodDots.geometry.attributes.position.array),...budget()});
  }
  for(const angle of [0,45,90,130]){
   for(const [view,yaw] of [['正面',.5],['側面',Math.PI/2]]){
    const image=shot({id:'muscle',angle,yaw,skin:0});
    pictures.push({name:angle+'° '+view,url:image.canvas.toDataURL('image/jpeg',.93)});
   }
   const {fore,marks,tendons,biceps,triceps}=api.elbowState();
   const endpoint=(o,end)=>new T.Vector3(0,end*.5,0).applyMatrix4(o.matrix);
   const close=(a,b)=>a.distanceTo(b);
   const distanceToSegment=(p,a,b)=>{const d=b.clone().sub(a);return p.distanceTo(a.clone().addScaledVector(d,Math.max(0,Math.min(1,p.clone().sub(a).dot(d)/d.lengthSq()))))};
   // Sample the actual tapered belly surfaces and the two forearm shafts.
   let clearance=Infinity;
   for(const muscle of [biceps,triceps]){
    const vertices=muscle.geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
     const q=new T.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(muscle.matrix);
     clearance=Math.min(clearance,distanceToSegment(q,new T.Vector3(0,-32,0),new T.Vector3(0,60,0))-5.2);
     for(const s of [-1,1]){
      const a=new T.Vector3(s*3.3,-3,0).applyMatrix4(fore.matrix),b=new T.Vector3(s*5,-89,0).applyMatrix4(fore.matrix);
      clearance=Math.min(clearance,distanceToSegment(q,a,b)-2.7);
     }
    }
   }
   arm.push({angle,biceps:marks.bicepsLength,triceps:marks.tricepsLength,clearance,
    bAnchor:close(endpoint(tendons[2],1),marks.bLocal.clone().applyMatrix4(fore.matrix)),
    tAnchor:close(endpoint(tendons[9],1),marks.tLocal.clone().applyMatrix4(fore.matrix)),
    origins:[close(endpoint(tendons[0],-1),marks.frontTop),close(endpoint(tendons[3],-1),marks.backTop)],
    ...budget()});
  }
  shot();const returned=budget();
  // Compose a readable evidence sheet from the actual WebGL frames.
  const canvas=document.createElement('canvas');canvas.width=1460;canvas.height=3060;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#e9f3f6';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.font='bold 24px sans-serif';ctx.fillStyle='#123448';
  for(const [i,item] of pictures.entries()){
   const img=new Image();img.src=item.url;await img.decode();
   const x=i<6?i%3*486:((i-6)%2)*486+243;
   const y=i<6?Math.floor(i/3)*510:(2+Math.floor((i-6)/2))*510;ctx.fillText(item.name,x+8,y+25);ctx.drawImage(img,x,y+30);
  }
  return {baseline,initial,ls,dy,motion,arm,returned,image:canvas.toDataURL('image/jpeg',.92)};
 });
 const {image,...report}=result;
 console.log(JSON.stringify(report));
 assert.deepEqual(result.returned,result.baseline);
 assert(result.motion.every(a=>a.triangles===result.baseline.triangles&&a.calls<=result.baseline.calls+1));
 assert(result.motion[1].heart<result.initial&&result.motion[3].lung>result.ls&&result.motion[3].diaphragm<result.dy);
 assert.notDeepEqual(result.motion[0].dots,result.motion[1].dots);
 for(let i=0;i<result.arm.length;i++){
  const a=result.arm[i];assert(a.clearance>=0,'muscle/bone contact '+JSON.stringify(a));
  assert(a.bAnchor<1e-4&&a.tAnchor<1e-4&&a.origins.every(x=>x<1e-4));
  if(i){assert(a.biceps<result.arm[i-1].biceps);assert(a.triceps>result.arm[i-1].triceps)}
 }
 await close();
 fs.mkdirSync('qa-artifacts',{recursive:true});fs.writeFileSync('qa-artifacts/atlas-motion.jpg',Buffer.from(image.split(',')[1],'base64'));
 // Verify actual app's opt-in controls and reduced-motion steps.
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'#/atlas-tour');await page.locator('.at-loading').waitFor({state:'hidden'});
 const play=page.locator('[data-at=play]');assert.match(await play.textContent(),/コマ送り/);
 await play.click();assert.match(await page.locator('.at-play output').textContent(),/息/);
 await page.locator('[data-at=organ-muscle]').click();const range=page.locator('.at-play input');
 assert.equal(await range.inputValue(),'0');assert.equal(await range.getAttribute('max'),'130');
 await play.click();assert.equal(await range.inputValue(),'10');
 await range.evaluate(e=>{e.value='90';e.dispatchEvent(new Event('input',{bubbles:true}))});assert.match(await page.locator('.at-play output').textContent(),/90°/);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await play.click();await page.waitForFunction(()=>document.querySelector('.at-play input').value!=='90');
 await play.click();assert.match(await play.textContent(),/動かす/);
 await page.locator('.at-tabs [data-at=whole]').click();assert.match(await page.locator('.at-play output').textContent(),/停止中/);
 await page.waitForFunction(()=>document.querySelector('.at-play output').textContent==='停止中');
 await play.click();await page.waitForFunction(()=>document.querySelector('.at-play output').textContent.includes('息'));
 await play.click();assert.match(await play.textContent(),/動かす/);
 assert.deepEqual(errors,[]);await page.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
