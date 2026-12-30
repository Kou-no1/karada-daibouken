// Instrument the shipped module only inside this disposable browser context.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=process.env.BASE_URL||'http://127.0.0.1:8020/';
async function fixture(browser,url=base,{mutate=false,width=360,height=360}={}){
 const p=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.route('**/fixture.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><link rel="icon" href="data:,"><canvas id="model"></canvas></html>'}));
 await p.goto(url+'fixture.html');
 await p.route('**/atlas-lab.js',async r=>{
  const res=await r.fetch();let body=await res.text();
  if(mutate){
   assert(body.includes('o.material.needsUpdate=true;'));
   body=body.replace('o.material.needsUpdate=true;','');
  }
  body=body.replace('return {draw,project(p)','return {body,renderer,scene,cam,flowPaths,getTunnel:()=>tunnel,draw,project(p)');
  await r.fulfill({response:res,body});
 });
 const src=await p.request.get(url+'src/atlas-tour.js');
 await p.addScriptTag({content:(await src.text()).replace('return {markup,sync,link','return {cat,markup,sync,link')});
 await p.evaluate(async({width,height})=>{
  const canvas=document.querySelector('canvas');canvas.style.cssText='width:'+width+'px;height:'+height+'px';
  const lab=await import('./src/three/atlas-lab.js');
  const api=window.api=lab.mountAtlas(canvas,()=>{throw Error('WebGL lost')});
  await api.prepareLimb?.();
  const out=document.createElement('canvas');out.width=width;out.height=height;
  const ctx=out.getContext('2d',{willReadFrequently:true});
  const cat=window.atlasTour.cat;
  window.shot=(state={})=>{
   const inset=api.draw({cat,hd:true,moving:true,id:'all',skin:.5,yaw:0,pitch:0,zoom:1,layer:'all',isolate:false,blood:false,inside:false,t:0,...state});
   const grad=ctx.createRadialGradient(width/2,height/2,0,width/2,height/2,width*.7);
   grad.addColorStop(0,'#214e62');grad.addColorStop(1,'#081e34');
   ctx.fillStyle=grad;ctx.fillRect(0,0,width,height);ctx.drawImage(canvas,0,0,width,height);
   if(inset){
    ctx.save();ctx.translate(8,inset.top);ctx.beginPath();ctx.rect(0,0,inset.W,inset.H);ctx.clip();
    ctx.strokeStyle='#a2f1ea';ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();for(const xy of inset.tail.split(' '))ctx.lineTo(...xy.split(',').map(Number));
    ctx.lineWidth=5;ctx.strokeStyle='#352416';ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle='#ffca39';ctx.stroke();
    ctx.translate(inset.x,inset.y);ctx.rotate(inset.angle*Math.PI/180);
    ctx.fillStyle='#ffcb30';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#19263b';ctx.fill(new Path2D('M-5 -6 L7 0 L-5 6 L-2 0Z'));ctx.restore();
   }
   return ctx;
  };
 },{width,height});
 return {p,errors,close:async()=>{assert.deepEqual(errors,[]);await p.close()}};
}
module.exports={launch,base,fixture};
