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
   const maps=new Set(),profiles={};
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
   frames.sort((a,b)=>a-b);
   return {calls,triangles,bytes,maps:maps.size,medianMs:(frames[5]+frames[6])/2,profiles};
  });
  console.log(JSON.stringify(report));
  await close();
  if(process.env.BASELINE==='1')return;
  assert.deepEqual(report.profiles.eye,['iris',false]);
  assert(report.calls<=409&&report.triangles<=630000);
  assert(report.bytes<=2*1024*1024*4);
  for(const id of ['heart','muscle','lungs','bones','brain','liver','kidney','pancreas','stomach','small','large','bladder','nerves','tongue','vessels','gullet']){
   assert.deepEqual(report.profiles[id],[id,['heart','muscle'].includes(id)]);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
