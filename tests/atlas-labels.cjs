// Exercise the actual SVG overlay. Check the nearest surface independently with Three.js rays.
const {launch,base}=require('./atlas-harness.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await launch();
 try{
  const p=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));
  for(const [file,from,to] of [
   ['atlas-tour','function labels(inset){','function labels(inset){window.pose=(settings)=>{Object.assign(st,settings);paint()};'],
   ['three/atlas-lab','const limb=st.leg?knee:elbow;', 'window.THREE_TEST=T;const limb=window.model=st.leg?knee:elbow;']
  ])await p.route('**/src/'+file+'.js',async route=>{
   const response=await route.fetch();
   await route.fulfill({response,body:(await response.text()).replace(from,to)});
  });
  await p.goto(base+'#/atlas-tour/muscle');
  await p.waitForFunction(()=>window.model&&window.pose);
  const dir=process.env.LABEL_DIR||'qa-artifacts/labels';
  fs.mkdirSync(dir,{recursive:true});
  const failures=[];
  let count=0,points=0;
  for(const limb of ['arm','leg']){
   if(limb==='leg'){
    await p.click('[data-at=leg]');
    await p.waitForFunction(()=>window.model?.shin);
   }
   for(const [view,yaw,pitch] of [['front',.5,0],['back',Math.PI,0],['side',Math.PI/2,0],['turn',-1.1,.37],['straight',0,0],['tilt',2.8,-.42]]){
    for(const angle of [0,90,130]){
     const settings={angle,yaw,pitch,zoom:1,compare:false,boneOnly:false};
     const result=await p.evaluate(async settings=>{
      window.pose(settings);
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const {camera,bones,muscles}=model,T=THREE_TEST;
      const svg=document.querySelector('.at-labels'),ray=new T.Raycaster();
      const objects=[...bones,...muscles.map(x=>x.m)];
      for(const m of objects)m.geometry.computeBoundingSphere();
      const kinds={'二頭筋':'biceps','三頭筋':'triceps','まえ':'front','うら':'back'};
      const dots=[...svg.querySelectorAll('circle')].map(c=>[+c.getAttribute('cx'),+c.getAttribute('cy')]);
      const issues=[];
      if(dots.length!==svg.querySelectorAll('path').length||dots.length!==svg.querySelectorAll('text').length)issues.push('orphan');
      if(dots.length===2&&Math.hypot(...dots[0].map((n,i)=>n-dots[1][i]))<10)issues.push('overlap');
      for(const [i,[x,y]] of dots.entries()){
       const expected=kinds[svg.querySelectorAll('text')[i].textContent];
       ray.setFromCamera({x:2*x/svg.clientWidth-1,y:1-2*y/svg.clientHeight},camera);
       const hit=ray.intersectObjects(objects,false)[0]?.object;
       const actual=muscles.find(x=>x.m===hit)?.p.kind;
       if(expected!==actual)issues.push([expected,actual||'bone or background']);
      }
      return {dots,issues};
     },settings);
     if(!result.dots.length||view==='side'&&result.dots.length!==2||result.issues.length)failures.push({limb,view,angle,...result});
     count++;points+=result.dots.length;
     if(['front','back'].includes(view))await p.locator('.at-stage').screenshot({path:dir+'/'+limb+'-'+view+'-'+angle+'.png'});
    }
   }
  }
  console.log(JSON.stringify({count,points,failures,errors}));
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
