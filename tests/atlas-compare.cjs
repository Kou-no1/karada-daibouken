const {launch,fixture,base}=require('./atlas-harness.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const {organs,view}=require('./organ-views.cjs');
const out=process.env.KARADA_SHOTS||'qa-artifacts/atlas';
async function capture(browser,tag,url){
 const {p,close}=await fixture(browser,url);
 const version=await p.evaluate(async()=> (await (await fetch('sw.js')).text()).match(/const VERSION='([^']+)'/)[1]);
 assert.equal(version,tag==='before'?'v1.1.0-rc.16':'v1.1.0-rc.17');
 const frames=await p.evaluate(()=>{
  const all=[];
  for(const [id,[name]] of Object.entries(atlasTour.cat).slice(1))for(const [view,yaw] of [['正面',0],['背面',Math.PI],['側面',Math.PI/2]])all.push({name,view,state:{id,yaw,t:.32}});
  api.sections.forEach((sections,k)=>sections.forEach(([name,a,b])=>[.2,.5,.8].forEach(f=>all.push({name,view:Math.round(f*100)+'%',state:{inside:true,blood:!!k,t:a+(b-a)*f}}))));
  return all;
 });
 assert.equal(frames.length,120);
 for(const id in organs){
  const name=await p.evaluate(id=>atlasTour.cat[id][0],id);
  for(const close of [false,true])frames.push({name,view:close?'単独拡大':'通常',id,close});
 }
 assert.equal(frames.length,134);
 const stat=await p.evaluate(()=>{shot();const {triangles,calls}=api.renderer.info.render;return {triangles,calls}});
 console.log(tag,stat);
 fs.mkdirSync(out+'/'+tag,{recursive:true});
 fs.writeFileSync(out+'/'+tag+'/frames.json',JSON.stringify({frames,stat,paths:await p.evaluate(()=>api.body.tubes)}));
 for(const [i,{state,id,close:isolated}] of frames.entries()){
  const img=id?await view(p,id,isolated):await p.evaluate(s=>shot(s).canvas.toDataURL('image/jpeg',.93),state);
  fs.writeFileSync(out+'/'+tag+'/'+i+'.jpg',Buffer.from(img.split(',')[1],'base64'));
  if(i%30===29)console.log(tag,i+1);
 }
 await close();
}
async function focusViews(browser){
 const {p,close}=await fixture(browser,base,{width:520,height:600});
 const dir=out+'/focus';
 fs.mkdirSync(dir,{recursive:true});
 for(const id of ['heart','kidney','adrenal','bones','vessels','muscle','nerves']){
  for(const isolate of [false,true]){
   if(isolate&&['bones','vessels','muscle','nerves'].includes(id))continue;
   const img=await p.evaluate(({id,isolate})=>{
    const state={id,isolate,yaw:['kidney','adrenal','nerves'].includes(id)?Math.PI:0};
    if(id==='muscle'){
     const [,a,b]=api.sections[1][6];
     Object.assign(state,{id:'all',inside:true,blood:true,t:(a+b)/2});
    }
    return shot(state).canvas.toDataURL('image/png');
   },{id,isolate});
   fs.writeFileSync(dir+'/'+id+(isolate?'-isolated':'')+'.png',Buffer.from(img.split(',')[1],'base64'));
  }
 }
 await close();
}
async function run(){
 const browser=await launch();try{
 if(!process.env.ONLY||process.env.ONLY==='before')await capture(browser,'before',process.env.BASELINE_URL||'http://127.0.0.1:8021/');
 if(!process.env.ONLY||process.env.ONLY==='after')await capture(browser,'after',base);
 if(!process.env.ONLY||process.env.ONLY==='focus')await focusViews(browser);
 if(!process.env.ONLY||process.env.ONLY==='sheets')await compare(browser);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

async function compare(browser){
 const read=tag=>JSON.parse(fs.readFileSync(out+'/'+tag+'/frames.json'));
 const before=read('before'),after=read('after');
 assert.deepEqual(after.frames,before.frames);
 assert.deepEqual(after.paths,before.paths);
 assert(after.stat.triangles<=before.stat.triangles&&after.stat.calls<=before.stat.calls);
 const page=await browser.newPage();
 const photos=[];
 for(const [i,f] of after.frames.entries()){
  const pair=await page.evaluate(async urls=>{
   const canvas=document.createElement('canvas');canvas.width=724;canvas.height=360;
   const ctx=canvas.getContext('2d');
   for(const [j,url] of urls.entries()){
    const img=new Image();img.src=url;await img.decode();ctx.drawImage(img,j*364,0);
   }
   return canvas.toDataURL('image/jpeg',.95);
  },['before','after'].map(t=>'data:image/jpeg;base64,'+fs.readFileSync(out+'/'+t+'/'+i+'.jpg').toString('base64')));
  const name=String(i+1).padStart(3,'0')+'.jpg';
  fs.writeFileSync(out+'/'+name,Buffer.from(pair.split(',')[1],'base64'));
  photos.push('<figure><figcaption>'+f.name+' ・ '+f.view+'</figcaption><img loading="lazy" width="724" height="360" src="'+name+'"></figure>');
 }
 await page.close();
 fs.writeFileSync(out+'/index.html','<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>からだ大探検 134画面の比較</title><style>body{background:#071d31;color:#fff;text-align:center;font-family:sans-serif;margin:0}header{background:#174761;padding:1em;position:sticky;top:0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,620px),1fr))}figure{margin:1em}img{width:100%;height:auto;margin-top:.5em}</style><header>左　RC16　｜　右　RC17　<a style="color:white" href="#organs">7部位の通常と単独拡大</a>　　<a style="color:white" href="#inside">体内の42画面へ</a></header><main>'+photos.slice(0,78).join('')+'</main><main id="inside">'+photos.slice(78,120).join('')+'</main><main id="organs">'+photos.slice(120).join('')+'</main></html>');
 console.log('134 pairs, unchanged route samples and sections, render budget OK');
}
