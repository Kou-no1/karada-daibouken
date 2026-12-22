const {launch,fixture}=require('./atlas-harness.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
 const {p,close}=await fixture(b,undefined,{width:460,height:640,mutate:!!process.env.NO_UPDATE});
 const report=await p.evaluate(()=>{
  const report={};
  const regions={abdomen:[-53,242,53,354],liver:[-43,242,-12,265],thorax:[-55,157,53,217],bowel:[-45,286,45,345]};
  for(const layer of ['all','bones','heart','nerves','stomach','lungs','kidney','all']){
   const ctx=shot({zoom:2.35,layer}),row={};report[layer==='all'&&report.all?'restored':layer]=row;
   for(const [name,[a,b,c,d]] of Object.entries(regions)){
    const [x,y]=api.project([a,b]),[u,v]=api.project([c,d]);
    const image=ctx.getImageData(x,y,u-x,v-y);
    let warm=0;
    for(let i=0;i<image.data.length;i+=4){
     const [r,g,b]=image.data.subarray(i,i+3);
     if(r>95&&r>g*1.25&&r>b*1.17)warm++;
    }
    row[name]=+(warm/(image.width*image.height)).toFixed(4);
   }
  }
  return report;
 });
 console.table(report);assert.deepEqual(report.all,report.restored);
 assert(report.all.abdomen>.6);
 const checks=[['bones','abdomen',.05],['heart','bowel',.18],['nerves','abdomen',.12],
  ['stomach','thorax',.13],['lungs','abdomen',.05],['kidney','thorax',.06]];
 const failed=checks.filter(([key,area,limit])=>report[key][area]>=limit);
 await close();
 assert.equal(failed.length,0,'LAYER_OPACITY '+failed.map(x=>x[0]).join(','));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
