const {launch,fixture,base}=require('./atlas-harness.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await launch();
 try{
 const {p,close}=await fixture(browser,base,{width:480,height:480});
 const result=await p.evaluate(async()=>{
  const assert=(ok,msg='geometry assertion')=>{if(!ok)throw Error(msg)};assert.equal=(a,b)=>assert(a===b,a+' != '+b);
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
   const {fore,muscles,bones,references,source,camera}=api.elbowState();
   // Measure actual displayed vertices, not the former schematic cylinders.
   const v=(m,i)=>new T.Vector3().fromBufferAttribute(m.geometry.attributes.position,i);
   const landmarkSpan=kind=>{
    const candidates=muscles.filter(o=>o.p.kind===kind).flatMap(({m,frames})=>{
     const a=frames[0],out=[];for(let i=0;i<a.length;i+=3)out.push({m,i:i/3,y:a[i+1],z:a[i+2]});
     return out;
    });
    const mean=y=>candidates.filter(q=>Math.abs(q.y-y)<=4).sort((a,b)=>(kind==='biceps'?1:-1)*(b.z-a.z)).slice(0,5).reduce((sum,q)=>sum+v(q.m,q.i).y,0)/5;
    return mean(200)-mean(75);
   };
   function surfaceDistance(point,target){
    const g=target.geometry,idx=g.index,tri=new T.Triangle(),near=new T.Vector3();let distance=Infinity;
    target.updateWorldMatrix(true,false);
    const local=target.worldToLocal(point.clone());
    for(let i=0;i<idx.count;i+=3){
     tri.set(v(target,idx.getX(i)),v(target,idx.getX(i+1)),v(target,idx.getX(i+2)));
     // Quantization can collapse a source triangle; its zero-area face
     // has no interior. Include all three segments instead.
     if(tri.getArea()<1e-10){
      for(const [a,b] of [[tri.a,tri.b],[tri.b,tri.c],[tri.c,tri.a]]){
       const edge=b.clone().sub(a),den=edge.lengthSq();
       distance=Math.min(distance,local.distanceTo(a.clone().addScaledVector(edge,den?Math.max(0,Math.min(1,local.clone().sub(a).dot(edge)/den)):0)));
      }
     }else distance=Math.min(distance,tri.closestPointToPoint(local,near).distanceTo(local));
    }
    return distance;
   }
   const anchors=muscles.flatMap(({m,p})=>p.anchors.map(a=>{
    const target=[...bones,...muscles.map(q=>q.m)].find(o=>o.name===source.parts.find(q=>q.id===a.bone).name);
    m.updateWorldMatrix(true,false);
    return surfaceDistance(m.localToWorld(v(m,a.index)),target);
   }));
   for(const mesh of [...bones,...muscles.map(q=>q.m)]){
    mesh.updateWorldMatrix(true,false);
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
     const p=mesh.localToWorld(v(mesh,i)).project(camera);
     assert(Math.abs(p.x)<1&&Math.abs(p.y)<1,'ordinary view clips '+mesh.name+' '+angle);
    }
   }
   const stats=budget();
   assert.equal(stats.triangles,47018);assert.equal(stats.calls,36);
   assert.equal(muscles.length,5);assert.equal(bones.length,31);
   assert(Math.abs(fore.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(new T.Vector3(...source.axis),(12-angle)*Math.PI/180)))<1e-6);
   assert(references.every((ref,i)=>ref.geometry.attributes.position.array.every((x,j)=>x===muscles[i].frames[0][j])));
   const cyan=ctx=>{const a=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;let n=0;for(let i=0;i<a.length;i+=4)if(a[i]>65&&a[i]<205&&a[i+1]>210&&a[i+2]>220)n++;return n};
   const unmarked=cyan(shot({id:'muscle',angle,yaw:Math.PI/2}));
   const image=shot({id:'muscle',angle,yaw:Math.PI/2,compare:true});
   assert(cyan(image)>unmarked+250,'visible comparison outline');
   const overlay=budget();assert.equal(overlay.calls,42);assert.equal(overlay.triangles,63324);
   pictures.push({name:angle+'° 輪郭',url:image.canvas.toDataURL('image/jpeg',.93)});
   arm.push({angle,biceps:landmarkSpan('biceps'),triceps:landmarkSpan('triceps'),anchors,maxAnchorGap:Math.max(...anchors),...stats,overlay});
  }
  shot();const returned=budget();
  // Compose a readable evidence sheet from the actual WebGL frames.
  const canvas=document.createElement('canvas');canvas.width=1460;canvas.height=3060;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#e9f3f6';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.font='bold 24px sans-serif';ctx.fillStyle='#123448';
  for(const [i,item] of pictures.entries()){
   const img=new Image();img.src=item.url;await img.decode();
   const x=i%3*486;
   const y=Math.floor(i/3)*510;ctx.fillText(item.name,x+8,y+25);ctx.drawImage(img,x,y+30);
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
  const a=result.arm[i];assert(a.maxAnchorGap<.03,'BP3D attachment '+JSON.stringify(a));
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
 assert.equal(await range.inputValue(),'0');
 assert.equal(await page.locator('.at-way').textContent(),'横');
 assert.match(await page.locator('.at-arm-credit').innerText(),/CC Attribution 4.0/);
 assert.match(await page.locator('[data-muscle=biceps]').textContent(),/曲げるほど/);assert.equal(await range.getAttribute('max'),'130');
 await play.click();assert.equal(await range.inputValue(),'10');
 await range.evaluate(e=>{e.value='90';e.dispatchEvent(new Event('input',{bubbles:true}))});assert.match(await page.locator('.at-play output').textContent(),/90°/);
 await page.locator('[data-at=compare]').click();assert.equal(await page.locator('[data-at=compare]').getAttribute('aria-pressed'),'true');
 assert(await page.locator('.at-reference-key').isVisible());
 // Keep the source links readable and compact at the most bent pose.
 await range.evaluate(e=>{e.value='130';e.dispatchEvent(new Event('input',{bubbles:true}))});
 assert.match(await page.locator('.at-play output').textContent(),/130°/);
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});
  const credit=await page.locator('.at-arm-credit').evaluate(el=>{
   const links=[...el.querySelectorAll('a')].map(a=>({name:a.textContent,url:a.href,display:getComputedStyle(a).display,decoration:getComputedStyle(a).textDecorationLine}));
   const lines=Math.round(el.getBoundingClientRect().height/parseFloat(getComputedStyle(el).lineHeight));
   return {links,lines,text:el.textContent,overflow:document.documentElement.scrollWidth>innerWidth};
  });
  assert.deepEqual(credit.links.map(({name,url})=>[name,url]),[
   ['CC Attribution 4.0 International','https://creativecommons.org/licenses/by/4.0/'],
   ['公式利用条件','https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html'],
   ['公式配布','https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html']
  ]);
  assert.equal(credit.text,'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International · 公式利用条件 · 公式配布（形状を加工・変形）');
  assert(credit.links.every(a=>a.display==='inline'&&a.decoration.includes('underline')));
  assert(credit.lines>=2&&credit.lines<=3,JSON.stringify({width,...credit}));
  assert(!credit.overflow);
 }
 await page.setViewportSize({width:390,height:844});
 await range.evaluate(e=>{e.value='90';e.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.locator('[data-at=bone-only]').click();assert(await page.locator('[data-at=compare]').isDisabled());
 await page.locator('[data-at=bone-only]').click();assert(await page.locator('.at-reference-key').isVisible());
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
