// Offline review only. Run against rc.15 on port 8020 with the atlas test harness.
const {launch,fixture}=require('./atlas-harness.cjs');
const fs=require('node:fs');
const assert=require('node:assert/strict');

async function compare(){
 const T=await import('./src/three/vendor/three.module.min.js');
 const {groups}=api.body, renderer=api.renderer;
 const size=600, n=512;
 renderer.setSize(size,size,false);
 const scene=new T.Scene();
 scene.background=new T.Color(0x15354a);
 for(const l of api.scene.children) if(l.isLight)scene.add(l.clone());
 const camera=new T.OrthographicCamera(-1,1,1,-1,1,2000);
 camera.position.z=900;
 const grid=document.createElement('canvas');
 const step=size+8;grid.width=step*3-8;grid.height=step*4-8+96;
 const ctx=grid.getContext('2d');ctx.fillStyle="#eef4f7";ctx.fillRect(0,0,grid.width,grid.height);
 ctx.fillStyle='#15354a';ctx.font='bold 39px "Noto Sans CJK JP", sans-serif';ctx.textAlign='center';
 ['現行版','模様のみ','模様 ＋ 凹凸'].forEach((label,i)=>ctx.fillText(label,i*step+size/2,62));
 const {sin,cos,PI,floor,abs,exp}=Math, tau=2*PI;
 function maps(kind){
  // Periodic value noise. The angular coordinate wraps around each mesh.
  let seed=1729;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const values=Float32Array.from({length:65536},rnd);
  const hash=(x,y)=>values[(x&255)+256*(y&255)];
  function noise(u,v,w,h){
   let x=u*w,y=v*h,i=floor(x),j=floor(y);
   x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
   const a=(i+w)%w,b=(a+1)%w;
   return (1-y)*((1-x)*hash(a,j)+x*hash(b,j))+y*((1-x)*hash(a,j+1)+x*hash(b,j+1))-.5;
  }
  function lobules(u,v){
   const x=u*48,y=v*26;
   let first=9,second=9,tone=0;
   for(let j=floor(y)-1;j<=floor(y)+1;j++)for(let i=floor(x)-1;i<=floor(x)+1;i++){
    const k=i&31;
    const d=(x-i-.12-.76*hash(k,j))**2+(y-j-.12-.76*hash(k+42,j))**2;
    if(d<first){second=first;first=d;tone=hash(k+80,j)-.5}
    else if(d<second)second=d;
   }
   return .23*tone-.18*exp(-14*(second-first))+.09-.14*first;
  }
  const color=new Uint8ClampedArray(n*n*4),height=new Uint8ClampedArray(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const u=i/n,v=j/n,grain=rnd()-.5;
   const broad=noise(u,v,12,8),fine=noise(u,v,172,126);
   let f;
   if(kind==='lungs'){
    f=lobules(u+.011*noise(u,v,26,16),v+.017*noise(u,v,26,14))+.17*fine+.18*grain;
   }else if(kind==='bones'){
    const pit=Math.max(0,noise(u,v,84,77)-.24);
    f=.13*broad+.11*noise(u,v,42,13)+.14*fine+.105*grain-4*pit*pit;
   }else{
    const heart=kind==='heart';
    const a=u+(heart ? .38*v+.062*sin(tau*v+1.7*sin(tau*u)):.012*sin(8*v+tau*u))+.009*broad;
    const bundle=noise(a,v,heart?36:24,5);
    const strand=noise(a,v,heart?154:128,11);
    f=.34*bundle+.42*strand+.14*broad+.095*grain+.055*cos(tau*(a*92+bundle));
   }
   const k=4*(j*n+i);
   color[k]=color[k+1]=color[k+2]=218+f*270;
   height[k]=height[k+1]=height[k+2]=128+f*340;
   color[k+3]=height[k+3]=255;
  }
  return [color,height].map(bytes=>{
   const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
   map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
   map.needsUpdate=true;return map;
  });
 }
 const rows=[
  ['muscle',o=>o.position.x===101&&o.position.z===13,[101,-215,13],33,-.37],
  ['bones',o=>o.position.x===42&&o.position.y===-555||
    o.geometry.parameters?.path?.points[0].x===50,[42,-546,0],22,.27],
  ['heart',()=>true,[6,-203,23],36,.18],
  ['lungs',o=>o.userData.side===-1,[-39,-188,0],46,-.27]
 ];
 for(const [row,[kind,select,center,span,yaw]] of rows.entries()){
  const pivot=new T.Group(),model=new T.Group();
  scene.add(pivot);pivot.add(model);pivot.rotation.y=yaw;
  model.position.set(...center).negate();
  camera.zoom=1/span;camera.updateProjectionMatrix();
  const [map,bump]=maps(kind);
  for(const source of groups[kind].children.filter(select)){
   const o=source.clone();o.material=source.material.clone();model.add(o);
   if(kind==='bones'&&o.geometry.type==='TubeGeometry'){
    // Tube U follows the shaft. Sphere U already goes around the bone.
    o.geometry=o.geometry.clone();
    const uv=o.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i)*6);
   }
  }
  if(model.children.length!==({bones:2,muscle:1,lungs:1}[kind]??model.children.length)||!model.children.length)throw Error(kind);
  for(let col=0;col<3;col++){
   for(const o of model.children){
    if(!col||kind==='heart'&&o.geometry.type!=='SphereGeometry')continue;
    o.material.map=map;o.material.bumpMap=col===2?bump:null;
    o.material.bumpScale={bones:1.1,muscle:.72,heart:.62,lungs:.45}[kind];
    o.material.needsUpdate=true;
   }
   renderer.render(scene,camera);
   ctx.drawImage(renderer.domElement,col*step,row*step+96);
   if(!col){
    ctx.fillStyle='#ffffff';ctx.textAlign='left';ctx.font='bold 28px "Noto Sans CJK JP", sans-serif';
    ctx.fillText(['上腕','大腿骨','心臓','肺'][row],16,row*step+136);
   }
  }
  scene.remove(pivot);map.dispose();bump.dispose();
  for(const o of model.children){o.material.dispose();if(o.geometry.type==='TubeGeometry'&&kind==='bones')o.geometry.dispose()}
 }
 return grid.toDataURL('image/jpeg',.94);
}
(async()=>{
 const browser=await launch();
 try{
  const {p,close}=await fixture(browser);
  const data=await p.evaluate(compare);
  assert(data.startsWith('data:image/jpeg;base64,'));
  await close();
  fs.writeFileSync(process.argv[2]||'tissue-closeups.jpg',Buffer.from(data.split(',')[1],'base64'));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
