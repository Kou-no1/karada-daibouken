// Run with BASE_URL pointing to a staged runtime. BASELINE=1 only reports measurements.
const {launch,fixture}=require('./atlas-harness.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await launch();
 try{
  const {p,close}=await fixture(browser);
  const report=await p.evaluate(()=>{
   const {renderer,body}=api,gl=renderer.getContext(),pixel=new Uint8Array(4);
   const frames=[];
   for(let i=0;i<15;i++){
    const start=performance.now();
    shot({yaw:i*.08});
    gl.readPixels(180,180,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    if(i>=3)frames.push(performance.now()-start);
   }
   const maps=new Set(),profiles={},vascular=[],contrast={};
   for(const [id,group] of Object.entries(body.groups)){
    for(const {material:m} of group.children){
     if(!m.map)continue;
     maps.add(m.map);
     if(m.bumpMap)maps.add(m.bumpMap);
     if(m.map.name===id||m.map.name==='iris')profiles[id]=[m.map.name,!!m.bumpMap];
    }
   }
   const {calls,triangles}=renderer.info.render;
   const bytes=[...maps].reduce((sum,t)=>sum+t.image.width*t.image.height*4,0);
   for(const map of maps){
    const data=map.image.data;
    if(!data)continue;
    let branches=0;
    for(let i=0;i<data.length;i+=4)if(data[i]-data[i+1]>8)branches++;
    if(branches>20)vascular.push(map.name);
    if(['brain','liver','kidney'].includes(map.name)){
     // Sample green-channel means on a coarse grid, ignoring fine grain.
     const n=map.image.width,step=n/32,means=[];
     for(let y=0;y<n;y+=step)for(let x=0;x<n;x+=step){
      let sum=0;
      for(let j=0;j<step;j++)for(let i=0;i<step;i++)sum+=data[4*((y+j)*n+x+i)+1];
      means.push(sum/(step*step));
     }
     means.sort((a,b)=>a-b);
     contrast[map.name]=means[921]-means[102];
    }
   }
   frames.sort((a,b)=>a-b);
   return {calls,triangles,bytes,maps:maps.size,vascular,contrast,medianMs:(frames[5]+frames[6])/2,profiles};
  });
  console.log(JSON.stringify(report));
  await close();
  if(process.env.BASELINE==='1')return;
  assert.deepEqual(report.profiles.eye,['iris',false]);
  assert.deepEqual(report.vascular.sort(),['diaphragm','kidney','large','liver','lungs','small','stomach']);
  assert(report.contrast.brain>35,'brain');
  // Half-amplitude tissue with the original vessel overlay. Guard against
  // both a flat surface and the earlier high-contrast mottling (62 / 70).
  for(const id of ['liver','kidney']){
   const spread=report.contrast[id];
   assert(spread>35&&spread<52,id+' contrast: '+spread);
  }
  assert(report.calls<=396&&report.triangles<=618496);
  assert(report.bytes<=2*1024*1024*4);
  for(const id of ['heart','muscle','lungs','bones','brain','liver','kidney','pancreas','stomach','small','large','bladder','nerves','tongue','vessels','gullet']){
   assert.deepEqual(report.profiles[id],[id,['heart','muscle'].includes(id)]);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
