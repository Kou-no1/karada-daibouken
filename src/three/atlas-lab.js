import * as T from './vendor/three.module.min.js';
// Positions in this teaching model: subject facing us, y down, z anterior.
const v=([x,y,z=0])=>new T.Vector3(x,-y,z);
const pi=Math.PI, tau=2*pi, clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const spline=ps=>new T.CatmullRomCurve3(ps.map(v));
function lights(scene){
 scene.add(new T.HemisphereLight(0xfff7ec,0x8393be,1.65));
 for(const [x,y,z,c,p] of [[-3,6,5,0xfff3e8,2.15],[3,2,-3,0x99eaff,3.2],[4,-1,4,0xffb7ab,.55]]){
  const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l);
 }
}
// Local, deterministic surface maps. No downloaded textures or external model data.
function wallMap(){
 const size=1536;
 let seed=14213;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sheet=document.createElement('canvas');sheet.width=sheet.height=size;
 const ctx=sheet.getContext('2d');
 const pixels=ctx.createImageData(size,size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x*tau/size,w=y*tau/size;
  const fibers=Math.sin(u*104+4*Math.sin(w*3+u*4))+Math.sin(w*67+5*Math.sin(5*u+w));
  const tone=226+9*Math.sin(u*4+Math.sin(w*6))*Math.cos(w*4)+6*Math.sin(u*19+Math.cos(w*7))*Math.cos(w*18)+3*fibers+rand()*17;
  const i=4*(y*size+x);pixels.data[i]=tone+9;pixels.data[i+1]=tone-3;pixels.data[i+2]=tone;pixels.data[i+3]=255;
 }
 ctx.putImageData(pixels,0,0);ctx.lineCap='round';
 drawBranches(ctx,size,rand,26);
 const tex=new T.CanvasTexture(sheet);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
 return tex;
}


function drawBranches(ctx,size,rand,count){
 function branch(x,y,a,len,width,depth){
  if(depth<1)return;
  let angle=a;
  for(let j=0;j<6;j++){
    angle+=.42*(rand()-.5);
    const xx=x+Math.cos(angle)*len/6,yy=y+Math.sin(angle)*len/6;
    for(const shift of [-size,0,size]){
      if(x+shift< -20||x+shift>size+20)continue;
      ctx.beginPath();ctx.moveTo(x+shift,y);ctx.lineTo(xx+shift,yy);
      ctx.strokeStyle='rgba(137,35,52,0.1)';ctx.lineWidth=width*3;ctx.stroke();
      ctx.strokeStyle='rgba(125,28,45,0.26)';ctx.lineWidth=width*(1-j*.07);ctx.stroke();
    }
    x=xx;y=yy;
    if(j===2||j===5)branch(x,y,angle+(j===2?1:-1)*(.4+rand()*.55),len*.61,width*.58,depth-1);
  }
  branch(x,y,angle,len*.68,width*.76,depth-1);
 }
 for(let i=0;i<count;i++)branch(rand()*size,rand()*size,rand()*tau,size*.12,1.5+rand()*2,5);
}

// Recreate the rc.15 vascular drawing once, after its 1024² noise samples.
// Bake the mask into each surface rather than adding geometry or another sampler.
function vesselMask(){
 const size=1024,canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d');
 let seed=14213;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<size*size;i++)rand();
 ctx.lineCap='round';
 drawBranches(ctx,size,rand,14);
 const pixels=ctx.getImageData(0,0,size,size).data;
 return (bytes,n)=>{
  const step=size/n;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   let sum=0;
   for(let j=0;j<step;j++)for(let i=0;i<step;i++)
    sum+=pixels[4*((size-1-y*step-j)*size+x*step+i)+3];
   const alpha=Math.min(.94,1.32*sum/(255*step*step));
   const k=4*(y*n+x);
   bytes[k]*=1-.72*alpha;
   bytes[k+1]*=1-.98*alpha;
   bytes[k+2]*=1-.95*alpha;
  }
 };
}

function surfaceMap(kind,overlay){
  const {sin,cos,floor,exp}=Math;
  // The short terminal bowel segment needs no large vascular mask.
  const n=kind==='large'&&!overlay?128:
    ['muscle','heart','lungs','liver','kidney','stomach'].includes(kind)?512:
    ['bones','brain','small','large','diaphragm'].includes(kind)?256:128;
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
  // Scalar, linear modulation preserves the base hue. Use the same red
  // channel for relief only where the directional fibres need it.
  const bytes=new Uint8ClampedArray(n*n*4);
  const base=['heart','muscle','diaphragm','bones','lungs'].includes(kind)?218:232;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const u=i/n,v=j/n,grain=rnd()-.5;
   const broad=noise(u,v,12,8),fine=noise(u,v,Math.min(172,n/2),Math.min(126,n/2));
   const mottled=noise(u,v,38,26);
   let f;
   switch(kind){
    case 'lungs':
     f=lobules(u+.011*noise(u,v,26,16),v+.017*noise(u,v,26,14))+.17*fine+.18*grain;
     break;
    case 'bones': {
     const pit=Math.max(0,noise(u,v,84,77)-.24);
     f=.13*broad+.11*noise(u,v,42,13)+.14*fine+.105*grain-4*pit*pit;
     break;
    }
    case 'diaphragm':
    case 'muscle':
    case 'heart': {
     const heart=kind==='heart';
     const a=u+(heart ? .38*v+.062*sin(tau*v+1.7*sin(tau*u)) : .012*sin(8*v+tau*u))+.009*broad;
     const bundle=noise(a,v,heart?36:24,5);
     const strand=noise(a,v,heart?154:128,11);
     f=.34*bundle+.42*strand+.14*broad+.095*grain+.055*cos(tau*(a*92+bundle));
     break;
    }
    // Outside surfaces only. Leave the internal voyage wall independent.
    case 'liver': f=.5*(.35*broad+.39*mottled+.16*fine+.08*grain);break;
    case 'kidney': f=.5*(.28*broad+.44*noise(u+.045*broad,v,27,10)+.09*mottled+.06*grain);break;
    case 'brain': f=.38*broad+.62*noise(u+.04*broad,v,28,18)+.12*fine+.04*grain;break;
    case 'pancreas': f=.25*noise(u,v,16,12)+.18*mottled+.12*grain;break;
    case 'stomach': f=.13*broad+.1*noise(u+.05*sin(tau*v),v,52,11)+.08*grain;break;
    case 'large': f=.08*cos(tau*(3*u+.11*broad))+.12*noise(u,v,50,7)+.075*grain;break;
    case 'small': f=.13*mottled+.08*grain+.075*noise(u,v,9,37);break;
    case 'gullet': f=.16*noise(u,v,36,5)+.09*grain;break;
    case 'bladder': f=.12*noise(u+.1*v,v,30,6)+.1*noise(u-.1*v,v,28,9);break;
    case 'iris': {
     // Sphere UVs place the forward pole on +Z. Radiate from the pupil.
     const angle=Math.atan2(sin(pi*(v-.5)),-cos(tau*u)*sin(pi*v))/tau;
     f=.48*noise(angle,v,76,3)+.16*grain;break;
    }
    case 'nerves': f=.13*noise(u,v,44,6)+.05*grain;break;
    case 'tongue': f=.23*fine+.15*grain;break;
    case 'gland': f=.18*mottled+.13*grain;break;
    case 'vessels': f=.09*noise(u,v,30,4)+.055*grain;break;
    case 'membrane': f=.105*broad+.065*grain;break;
   }
   const k=4*(j*n+i);
   bytes[k]=bytes[k+1]=bytes[k+2]=base+f*270;
   bytes[k+3]=255;
  }
  if(overlay)overlay(bytes,n);
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n);
  if(overlay||kind==='brain')map.anisotropy=2;
  map.name=kind;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

function makeBody(){
 const maps={};
 let overlay;
 const profiles={
  nerves:'nerves',muscle:'muscle',diaphragm:'diaphragm',heart:'heart',lungs:'lungs',bones:'bones',
  liver:'liver',kidney:'kidney',brain:'brain',pancreas:'pancreas',stomach:'stomach',
  small:'small',large:'large',bladder:'bladder',vessels:'vessels',tongue:'tongue',
  thyroid:'gland',adrenal:'gland',pituitary:'gland',gullet:'gullet',
  airway:'membrane',bile:'membrane',mouth:'membrane',nose:'membrane',ear:'membrane'
 };
 const root=new T.Group(), groups={}, pickable=[];
 // The cord follows the posterior contour of the neck and trunk. All branches
 // and signal paths share the same anchors (coordinates in model units).
 const spineZ=y=>-8.8-13*clamp((y-105)/45,0,1);
 const cordZ=y=>spineZ(y)-13.7;
 const cord=[[0,54,-9],[0,76,-20],...[90,105,125,150,210,260,290].map(y=>[0,y,cordZ(y)])];
 const arms=[],fineNerves=[];
 const aorta=[[8,189,26],[6,172,19],[13,160,9],[25,163,0],[26,181,-4],[18,182,-8],[7,179,-10],[6.5,201,-11],[7,259,-12],[7,316,-12]];
 const cava=[[-8,193,18],[-10,207,5],[-7,225,-10],[-7,259,-12],[-7,316,-12]];
 let id;
 function part(key){id=key;if(!groups[id]){groups[id]=new T.Group();root.add(groups[id]);}}
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{density:{value:.45}},
 vertexShader:`varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 n;uniform float density;void main(){float rim=pow(1.-abs(normalize(n).z),2.1);gl_FragColor=vec4(.45+.32*rim,.85,.99,density*(.15+1.18*rim));}`});
 function mesh(g,c,profile){
  const m=new T.Mesh(g,id==='skin'?glass:new T.MeshStandardMaterial({color:c,roughness:.42,side:T.DoubleSide}));
  const tube=!!g.parameters?.tubularSegments;
  let kind=profile??profiles[id];
  if(id==='eye'&&tube)kind='nerves';
  if(tube&&(id==='heart'||id==='kidney'))kind='vessels';
  if(tube&&(id==='bladder'||id==='pancreas'))kind='membrane';
  if(kind&&g.attributes.uv){
   if(tube){
    // Tube U follows the path. Match the sphere convention (U wraps around).
    // Use a whole number of repeats along long tubes, preserving the seam.
    const uv=g.attributes.uv,{path,radius}=g.parameters;
    // Allow a branching tree to span several folds of bowel.
    const spacing=kind==='small'||kind==='large'?4:1;
    const repeats=Math.max(1,Math.round(path.getLength()/(spacing*tau*radius)));
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i)*repeats);
   }
   const mat=m.material;
   const vascular=g.attributes.position.count>700&&
    ['lungs','liver','kidney','stomach','small','large','pancreas','bladder','diaphragm'].includes(id);
   const key=vascular?kind+'-vascular':kind;
   mat.map=maps[key]??=surfaceMap(kind,vascular?(overlay??=vesselMask()):null);
   if(kind==='heart'||kind==='muscle'||kind==='diaphragm'){
    mat.bumpMap=mat.map;mat.bumpScale=kind==='heart' ? .58 : .82;
   }
   if(g.attributes.position.count>700&&['heart','lungs','brain','liver','stomach','kidney','small','large','diaphragm'].includes(id))mat.roughness=.36;
  }
  m.material.forceSinglePass=true;m.userData.part=id;groups[id].add(m);if(id!=='skin')pickable.push(m);else m.renderOrder=5;
  return m;
 }
 function egg(p,s,c,angle=0,warp=null,profile){
  const geo=new T.SphereGeometry(1,id==='brain'&&warp?204:warp?104:24,id==='brain'&&warp?144:warp?72:16);
  if(warp){const a=geo.attributes.position;
   for(let i=0;i<a.count;i++)a.setXYZ(i,...warp(a.getX(i),a.getY(i),a.getZ(i)));
   geo.computeVertexNormals();
  }
  const o=mesh(geo,c,profile);o.position.copy(v(p));o.scale.set(...s);o.rotation.z=angle;return o;
 }
 function pipe(path,r,c,n=32){
  const curve=spline(path);return mesh(new T.TubeGeometry(curve,n,r,10,false),c);
 }
 // Smooth loft, varying two radii, center and depth at anatomical landmarks.
 function loft(rows,c){
  const pts=[],ix=[],uv=[],n=id==="skin"?48:96;
  const paths=[0,2].map(k=>new T.CatmullRomCurve3(rows.map(([x,y,w,d,z=0])=>k?new T.Vector3(w,d,0):new T.Vector3(x,y,z)),false,'catmullrom',.4));
  const len=(rows.length-1)*8;
  for(let i=0;i<=len;i++){
   const p=paths[0].getPoint(i/len),r=paths[1].getPoint(i/len);
   for(let j=0;j<n;j++){
    const a=j*tau/n;uv.push(j/n,i/len);pts.push(p.x+Math.max(.05,r.x)*Math.cos(a),-p.y,p.z+Math.max(.05,r.y)*Math.sin(a));
    if(i){const k=i*n+j,h=i*n+(j+1)%n;ix.push(k-n,k,h-n,h-n,k,h)}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();
  // Orient surface outwards.
  if(g.attributes.normal.getX(n)<0){for(let k=0;k<ix.length;k+=3)[ix[k],ix[k+1]]=[ix[k+1],ix[k]];g.setIndex(ix);g.computeVertexNormals()}
  return mesh(g,c);
 }
 const bone=0xffedd0,nerve=0xffce5c,red=0xf04955,blue=0x498dde,air=0x8fe4e5;
 part('skin');
 loft([[0,3,0,0],[0,8,20,23],[0,21,33,36],[0,42,36,44],[0,60,34,41,3],[0,79,29,34,6],[0,93,19,24,9],[0,98,12,14,13],[0,100,0,0,15]]);
 egg([0,62,43],[6,12,7],0);egg([0,78,41],[10,3,3],0);
 loft([[0,72,24,22,-7],[0,102,23,24,-6],[0,119,32,30,-4],[0,134,78,39],[0,148,89,43],[0,174,78,49],[0,202,74,52],[0,239,68,47],[0,282,59,44],[0,314,64,46],[0,352,77,50,-4],[0,374,75,46,-5],[0,396,49,32,-5],[0,400,0,0]]);
 for(const s of [-1,1]){
  part('skin');
  const side=rows=>rows.map(([x,...rest])=>[x*s,...rest]);
  egg([s*35,58,-1],[6,12,7],0);
  loft(side([[79,134,0,0],[84,141,17,21],[91,159,24,29],[97,186,21,25],[108,234,18,22],[116,270,15,17,-6],[122,295,17,19,-2],[131,338,13,14,4],[136,373,10,11,10],[139,389,14,9,12],[142,413,13,8,14],[142,418,0,0,14]]));
  for(let j=0;j<4;j++)pipe(side([[132+j*6.7,407,14],[132+j*7,422,16],[131+j*8,438+[0,6,4,-3][j],20]]),3,0,9);
  pipe(side([[130,389,14],[123,398,19],[119,411,22]]),4,0,9);
  loft(side([[39,349,29,34,-4],[40,381,38,46,-5],[42,424,38,46,0],[43,477,30,35,1],[43,536,22,25,1],[43,557,22,25,3],[44,573,20,22,0],[45,618,24,30,-9],[44,661,19,22,-8],[43,715,12,15,-4],[43,738,14,16,-1],[43,756,12,14,0],[43,761,0,0]]));
  egg([44*s,751,18],[17,14,40],0);egg([45*s,754,45],[19,10,24],0);
  part('bones');
  for(const [a,b,r] of [[[88,156,0],[115,270,-6],6],[[112,272,-6],[134,376,10],3],[[121,271,-6],[141,376,10],3],[[50,375,0],[42,555,0],9],[[42,567,0],[42,738,0],7],[[56,569,-3],[52,734,-4],3]]){
   pipe(side([a,b]),r,bone,5);
   for(const p of side([a,b]))egg(p,[1.48*r,r*1.45,r*1.5],bone);
  }
  egg([s*40,354,-18],[28,37,13],bone,s*.42);
  pipe(side([[0,148,28],[48,139,21],[87,148,0]]),4,bone);
  for(let i=0;i<10;i++)pipe(side([[4,145+i*10,spineZ(145+i*10)],[45,146+i*10,-25],[62+7*Math.sin(i*.35),158+i*10,0],[44,168+i*10,31],[9+i*1.5,167+i*9,42]]),1.75,bone);
  part('muscle');
  egg([s*101,215,13],[12,49,12],0xc84643,s*.21);
  egg([s*100,218,-15],[12,48,11],0x9f3545,s*.2);
  for(let j=-1;j<=1;j++)egg([s*(42+j*14),461,22],[11,72-j*4,12],0xc64b49,s*.055*j);
  egg([s*45,620,-20],[15,54,15],0xb14745);
  part('nerves');
  const arm=side([[0,125,cordZ(125)],[19,133,-20],[78,152,3],[108,241,6],[124,302,0],[140,407,16]]);
  arms.push(arm);pipe(arm,2.1,nerve);
  const rootPoint=[s*6,325,-35];
  pipe([rootPoint,...side([[40,380,-22],[42,568,-10],[43,746,4]])],2.1,nerve);
  for(let j=0;j<4;j++)fineNerves.push([[s*(.14+j*.26),289,cordZ(289)],[s*(1+j*1.8),306,-36+j*.4],rootPoint]);
  for(let i=0;i<8;i++){
    const y=153+i*21;
    fineNerves.push(side([[y<=290?0:4,y,cordZ(y)],[25,y+8,-26],[55,y+17,-7]]));
  }
 }
 part('bones');
 for(let i=0;i<26;i++){
   const y=95+i*10;
   egg([0,y,spineZ(y)],[8+i*.12,4.6,7],bone).name='vertebra-'+i;
 }
 egg([0,44,0],[34,38,40],bone);
 part('brain');
 for(const s of [-1,1]){
  // Interlocking gyri and sulci, with a flattened medial wall.
  egg([s*14,37,-4],[18,27,36],0xeea298,0,(x,y,z)=>{
   const u=12*z+1.6*Math.sin(6*y+2*x)+1.3*Math.cos(8*x-3*z);
   const w=12*y+1.7*Math.sin(7*x+4*z)+Math.sin(5*z-3*y);
   const f=1-.115*Math.exp(-9*Math.sin(u)**2)-.078*Math.exp(-11*Math.cos(w)**2)+.023*Math.sin(u+w);
   return [s*Math.max(-.75,x*s*f),y*f,z*f]});
  egg([s*9,63,-18],[11,9,13],0xe98684);
 }
 part('nerves');
 const spinal=pipe(cord,3.7,nerve,90);spinal.name='spinal-cord';
 // Narrow the final ten units into the fan of lumbar nerve roots.
 const cordPos=spinal.geometry.attributes.position;
 for(let i=0;i<cordPos.count;i++){
   const y=-cordPos.getY(i),z=cordZ(y);
   if(y<280)continue;
   const taper=1-.71*T.MathUtils.smoothstep(y,280,290);
   cordPos.setX(i,cordPos.getX(i)*taper);
   cordPos.setZ(i,z+(cordPos.getZ(i)-z)*taper);
 }
 spinal.geometry.computeVertexNormals();
 // One draw for thin nerve roots, including the cauda equina.
 const roots=new T.BufferGeometry(),vertices=[];
 for(const path of fineNerves){
   const g=new T.TubeGeometry(spline(path),12,.76,7,false);
   for(const i of g.index.array)vertices.push(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i));
   g.dispose();
 }
 roots.setAttribute('position',new T.Float32BufferAttribute(vertices,3));roots.computeVertexNormals();
 mesh(roots,nerve).name='nerve-roots';
 part('eye');
 for(const s of [-1,1]){
  egg([s*15,56,32],[7,7,7],0xfff4e5);egg([s*15,56,38],[4,4,2],0x277d92,0,null,'iris');egg([s*15,56,40],[2,2,1],0x14283c);
  pipe([[s*15,56,29],[s*4,54,12],[s*15,45,-24]],1.5,nerve);
 }
 part('ear');
 for(const s of [-1,1]){
  const arc=Array.from({length:20},(_,j)=>[s*(36+2*Math.sin(j*.3)),57+10*Math.cos(.28*j),-2+6*Math.sin(.28*j)]);
  pipe(arc,2.4,0xefac8f);
  pipe([[s*37,58,-1],[s*25,58,-1]],2.1,0xf2957a);
  const spiral=Array.from({length:42},(_,j)=>[s*21,58+Math.sin(j*.31)*(6-j*.12),Math.cos(j*.31)*(6-j*.12)]);
  pipe(spiral,1.05,0xffcf77);
 }
 part('nose');egg([0,64,36],[6,6,10],0xd88b73);
 part('tongue');egg([0,79,30],[9,3,12],0xf36e78);
 part('pituitary');egg([0,62,6],[3.2,3,3],0xffc059);
 part('thyroid');
 for(const s of [-1,1])egg([s*7,115,14],[5,10,5],0xf09853,-s*.2);
 egg([0,117,15],[7,3,3],0xf09853);
 part('airway');
 const inlet=[[0,63,43],[0,61,16],[0,72,0],[0,101,6],[0,159,4]];
 pipe(inlet,5,air);
 for(let i=0;i<14;i++)egg([0,100+i*4.2,5],[5.6,1.3,5.6],0xc8eddd);
 for(const s of [-1,1]){
  part('lungs');
  // The right lung has an additional horizontal fissure. The left accommodates the heart.
  const lung=egg([s*39,190,0],[29,53,36],0xe68d91,s*.13,(x,y,z)=>{
    const oblique=Math.exp(-(((y+.08+z*.42-x*s*.09)/.038)**2));
    const horizontal=s<0?Math.exp(-(((y-.035-z*.045)/.029)**2))*clamp((z+.25)*4,0,1):0;
    const notch=s>0?.38*Math.exp(-(((y+.31)/.39)**2))*Math.max(0,-x)*Math.max(0,z):0;
    const f=1-.087*oblique-.073*horizontal;
    return [x*(1-.26*y)*f+s*notch,y<-.6?-.6+(y+.6)*.39+.105*z*z:y,z*(1-.19*y)*f];
  });
  lung.userData.side=s;
  part('airway');
  const path=[[0,158,4],[s*24,174,4],[s*38,186,7]];
  pipe(path,4,air);
  for(let i=0;i<4;i++){
   const end=[s*(31+6*i),i===0?162:188+i*8,12];
   pipe([path[1],[s*(31+i*3),180,9],end],2,air);
   for(let j=-1;j<=1;j++){
     const tip=[end[0]+j*6,end[1]+(i===0?-8:7),17];
     pipe([end,tip],.94,air,6);
     for(let m of [-1,1])pipe([tip,[tip[0]+m*3,tip[1]+(i===0?-4:4),19]],.41,air,4);
   }
  }
 }
 part('diaphragm');
 egg([0,237,-2],[66,17,40],0xb1687a,0,(x,y,z)=>[x,y*.16+.8-1.6*x*x-.7*z*z,z]);
 part('heart');
 // Project coronary branches onto the same distorted ventricular surface.
 const ventricle=(x,y,z)=>{
   const groove=Math.exp(-(((x-.14+.22*y)/.061)**2))*Math.max(0,z);
   return [x*(1+.25*y)-.07*y*y,y,z*(1+.19*y-.073*groove)];
 };
 const vent=egg([6,207,23],[22.4,29,18],0xbe3843,.54,ventricle);
 vent.userData.chamber='ventricle';vent.updateMatrix();
 const surface=(x,y)=>{
   const vtx=new T.Vector3(...ventricle(x,y,Math.sqrt(Math.max(.01,1-x*x-y*y))));
   vtx.applyMatrix4(vent.matrix);return [vtx.x,-vtx.y,vtx.z+.19];
 };
 for(const sign of [-1,1]){
   const atrium=egg([sign*10+4,191,19],[14,13,14],sign<0?0x9d3247:0xb43c46,sign*.32,
     (x,y,z)=>[x*(1+.12*Math.cos(y*7)),y,z*(1+.08*Math.sin(8*x))]);
   atrium.name=sign<0?'right-atrium':'left-atrium';
   atrium.userData.chamber='atrium';
   egg([sign*13+4,190,32],[6,8,4.5],0xc0434b,sign*.74,(x,y,z)=>[x*(1+.4*y),y,z]).userData.chamber='atrium';
 }
 function coronary(points,r,c){pipe(points.map(([x,y])=>surface(x,y)),r,c,r<.45?14:24).userData.chamber='ventricle'}
 for(const [offset,color] of [[0,0xff9162],[.068,0x815067]]){
   const xy=t=>[.14-.22*t+.035*Math.sin(t*8)+offset,t];
   coronary(Array.from({length:21},(_,j)=>xy(.74-j*.08)),.61,color);
   for(let j=0;j<8;j++){
     const y=.54-j*.145,side=j%2?1:-1;
     const ends=Array.from({length:8},(_,i)=>[xy(y)[0]+side*i*.078*(1-Math.abs(y)*.64),y-i*.035+.025*Math.sin(i*1.45+j)]);
     coronary(ends,.34,color);
     if(!offset)coronary([ends[3],[ends[4][0],ends[4][1]-.08],[ends[5][0],ends[5][1]-.13]],.2,0xffa176);
   }
 }
 coronary([[-.87,.13],[-.63,.44],[-.32,.55],[0,.57],[.42,.54],[.77,.4]],.85,0xf39769);

 // Anchor each branch on the ascending side of the same arch centerline.
 const axis=spline(aorta);
 for(const [j,u] of [.125,.153,.188].entries()){
   const p=axis.getPointAt(u);
   pipe([[p.x,-p.y,p.z],[8+j*7,152,13-j*4],[5+j*10,145,12-j*4]],1.9,0xd64545);
 }
 pipe([[-8,199,29],[2,186,34],[1,175,29],[-16,173,20]],4.15,0x5586c3);
 part('liver');
 loft([[-25,222,0,0,8],[-22,226,24,14,8],[-16,235,44,26,7],[-20,246,42,29,8],[-27,254,35,24,7],[-35,261,26,17,8],[-45,269,14,11,7],[-48,273,0,0,7]],0xa54237);
 part('pancreas');
 for(let i=0;i<18;i++)for(let j=0;j<3;j++){
   const a=i*1.13+tau*j/3;
   egg([-15+i*3.12,271-i*.86+Math.sin(a)*3,-8+Math.cos(a)*3],[5,5.8-i*.16,4],0xeeb06a,a);
 }
 part('bile');egg([-33,259,26],[6,11,5],0x75b759,-.4);
 const bile=[[-33,255,25],[-26,258,12],[-21,270,9],[-19,279,8]];
 pipe(bile,1.8,0x89c34f);
 const juice=[[34,259,0],[10,265,0],[-12,270,0],[-19,279,8]];
 part('pancreas');pipe(juice,1.4,0xffe08a);
 part('bladder');egg([0,371,14],[18,16,15],0xe3a359);pipe([[0,380,14],[0,396,11]],2.6,0xe3a359);
 const urine=[];
 for(const s of [-1,1]){
  const y=s<0?267:260;
  part('kidney');
  egg([s*37,y,-22],[14.7,23,13],0xb74141,s*.18,(x,y,z)=>[x*(1+.055*y)+s*.48*Math.exp(-10*y*y)*Math.max(0,-s*x),y,z*(1+.08*y-.18*Math.exp(-15*y*y)*Math.max(0,-s*x))]);
  // Artery behind the vena cava, vein anterior to the aorta.
  const renalSide=s<0?'right':'left';
  pipe([aorta[8],[s*14,y,-17],[s*28,y+3,-19]],2.3,red,16).name=renalSide+'-renal-artery';
  pipe([cava[3],[s*14,y-7,-7],[s*28,y-3,-19]],2.3,blue,16).name=renalSide+'-renal-vein';
  part('adrenal');egg([s*37,y-22,-21],[10,6,7],0xf7c762,s*.4);
  part('bladder');
  const way=[[s*29,y,-19],[s*23,286,-18],[s*22,327,-15],[s*13,363,8]];
  urine.push(way);pipe(way,2,0xffcb70);
 }
 // Routes are continuous splines. Their samples also drive the tracker in the endoscopic view.
 function route(segments){
  const list=[segments[0][1][0]],ends=[];
  for(const [name,ps] of segments){list.push(...ps.slice(list.length===1?1:0));ends.push([name,list.length-1])}
  const curve=spline(list),pts=curve.getPoints((list.length-1)*16);
  let prev=0;
  const sections=ends.map(([name,i])=>{const start=prev;prev=i*16;return {name,start,end:prev}});
  return {pts,sections};
 }
 const gut=route([
 ['口',[[0,78,44],[0,78,22],[0,82,-5]]],
 ['食道',[[0,106,-9],[0,160,-10],[1,209,-9],[9,230,0]]],
 ['胃',[[24,237,10],[36,244,14],[35,258,16],[23,269,17],[5,268,14],[-9,268,9]]],
 ['小腸',[[-20,275,8],[-17,286,1],[-1,282,-3],[21,285,0],[31,296,7],[18,304,12],[2,301,10],[-14,296,11],[-29,301,13],[-26,311,17],[-9,311,19],[10,313,18],[25,314,14],[30,324,10],[17,330,14],[6,324,20],[-7,322,19],[-20,320,13],[-30,327,11],[-25,337,9],[-11,333,14],[1,337,13],[13,343,15],[25,341,9],[25,353,5],[10,356,2],[-6,351,3],[-22,348,5],[-43,344,5]]],
 ['大腸',[[-46,322,6],[-46,290,7],[-35,282,20],[0,291,28],[39,279,21],[46,288,9],[45,339,5],[32,356,7],[11,360,1],[0,365,-8]]],
 ['直腸・こう門',[[0,378,-12],[0,395,-10]]]]);
 const blood=route([
 ['右心房・右心室',[[-10,188,28],[-10,201,33],[1,213,34]]],
 ['肺動脈',[[0,180,33],[-18,173,20],[-42,182,11]]],
 ['肺の毛細血管',[[-53,193,12],[-49,205,10],[-39,210,9]]],
 ['肺静脈',[[-20,197,7],[11,192,12]]],
 ['左心房・左心室',[[16,201,22],[17,218,30]]],
 ['大動脈・動脈',[[10,184,25],[19,151,13],[60,146,8],[90,161,7],[104,211,6]]],
 ['筋肉の毛細血管',[[107,220,15],[111,224,15],[114,216,14]]],
 ['静脈・大静脈',[[107,177,14],[87,144,13],[59,137,15],[-6,146,15],[-10,188,28]]]]);
 const tubes=[gut,blood];
 tubes.forEach(({pts,sections},l)=>sections.forEach(({start,end},i)=>{
   part(l?'vessels':['mouth','gullet','stomach','small','large','large'][i]);
   const r=l?[3,3,1.5,3,3,3.4,1.2,3.1][i]:[3.5,3.2,6,5.2,8,5][i];
   const c=l?(i<2||i===7?blue:i===2||i===6?0xa66cbd:red):[0xe76469,0xf7a58c,0xf98268,0xffaf86,0xd66974,0xdd7975][i];
   const path=new T.CatmullRomCurve3(pts.slice(start,end+1).filter((_,k)=>k%4===0));
   const ring=!l&&(i===4||i===3);
   const tube=new T.TubeGeometry(path,(end-start)*(i===4&&!l?4:1),r,ring?30:16,false);
   if(ring){
    const pos=tube.attributes.position,n=tube.parameters.tubularSegments;
    for(let j=0;j<=n;j++){
      const center=path.getPointAt(j/n);
      for(let k=0;k<=30;k++){
       const a=k*tau/30,idx=j*31+k;
       const lobes=.5+.5*Math.cos(tau*30*j/n+.64*Math.sin(a*3+j*.045));
       const f=i===4?1.15-.25*lobes**3+.035*Math.cos(a*3):.94+.018*Math.cos(j*.49+a);
       const p=new T.Vector3().fromBufferAttribute(pos,idx).sub(center).multiplyScalar(f).add(center);
       pos.setXYZ(idx,p.x,p.y,p.z);
      }
    }
    tube.computeVertexNormals();
   }
   mesh(tube,c);
 }));
 part('mouth');egg([0,78,42],[11,3.8,4],0xe9706e);
 part('stomach');
 // Offset successive cross sections to model the fundus and pyloric curve.
 const sac=loft([[32,223,0,0,9],[32,225,8,7,9],[30,230,14,11,11],[27,237,19,14,12],[30,246,18,15,13],[31,253,17,14,14],[25,260,20,13,15],[18,266,24,11,15],[17,272,18,8,15],[21,276,8,5,14],[22,277,0,0,14]],0xf18471);
 sac.geometry.translate(-24,250,-13);sac.position.set(24,-250,13);
 // Form one tapered tube. Snap the closest ring to the arch landmark
 // before computing normals, then copy the common ring to both meshes.
 const segments=144,sides=10,stride=sides+1;
 const geom=new T.TubeGeometry(axis,segments,5.2,sides,false);
 const positions=geom.attributes.position,centers=axis.getSpacedPoints(segments);
 const landmark=axis.points[4];
 const cut=centers.reduce((best,c,i)=>c.distanceToSquared(landmark)<centers[best].distanceToSquared(landmark)?i:best,0);
 for(let i=0;i<=segments;i++){
   const c=centers[i],ratio=1-.5*T.MathUtils.smoothstep(i/segments,.26,.52);
   for(let k=i*stride;k<(i+1)*stride;k++){
    const point=new T.Vector3().fromBufferAttribute(positions,k).sub(c).multiplyScalar(ratio).add(i===cut?landmark:c);
    positions.setXYZ(k,point.x,point.y,point.z);
   }
 }
 geom.computeVertexNormals();
 function aorticSection(first,end){
   const g=new T.BufferGeometry(),offset=first*stride;
   for(const [key,attr] of Object.entries(geom.attributes)){
    const size=attr.itemSize;
    g.setAttribute(key,new T.BufferAttribute(attr.array.slice(offset*size,(end+1)*stride*size),size));
   }
   const indices=geom.index.array.subarray(first*sides*6,end*sides*6);
   g.setIndex(new T.BufferAttribute(indices.map(i=>i-offset),1));
   // Retain the original continuous path for the renal anchors and inspection.
   g.parameters={...geom.parameters,tubularSegments:end-first};
   return mesh(g,red);
 }
 part('heart');
 const arch=aorticSection(0,cut);arch.name='aortic-arch';
 part('vessels');
 const trunk=aorticSection(cut,segments);trunk.name='aorta';
 geom.dispose();
 const lowerCava=pipe(cava,3.1,blue,60);lowerCava.name='inferior-cava';
 for(const side of [-1,1]){
  for(const j of [-1,1]){
   const col=j===1?red:blue;
   const leg=[(j===1?aorta:cava).at(-1),[side*39+j*4,390,-8],[side*41+j*4,550,5],[side*45+j*4,740,5]];
   pipe(leg,2.6,col).userData.iliac=true;
   pipe([[j*8,154,7],[side*15+j*3,101,7],[side*19+j*3,38,5]],1.9,col);
   if(side<0)pipe([[j*7,159,7],[-84+j*4,155,8],[-104+j*4,220,6]],2.3,col);
   pipe([[side*108+j*4,216,6],[side*116+j*4,270,3],[side*140+j*3,401,18]],1.9,col);
   pipe([[0,181,16],[side*30,179+j*8,10],[side*50,190+j*8,11]],2.5,col);
  }
 }
 return {root,groups,pickable,glass,tubes,urine,bile,juice,inlet,arms,cord,arch,trunk,lowerCava};
}
// Magnified lumen, drawn at its own scale. The inset and the tunnel use one cursor.
function lumen(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(76,1,.04,58);
 const light=new T.PointLight(0xffebd2,15,18,1.6);scene.add(light,new T.AmbientLight(0xff9999,.45));
 const n=76,m=260,attr=new Float32Array((m+1)*n*3),cols=new Float32Array(attr.length),index=[];
 for(let i=1;i<=m;i++)for(let j=0;j<n;j++){
   const k=i*n+j,h=i*n+(j+1)%n;index.push(k-n,k,h-n,h-n,k,h);
 }
 const g=new T.BufferGeometry();g.setIndex(index);
 g.setAttribute('position',new T.BufferAttribute(attr,3));g.setAttribute('color',new T.BufferAttribute(cols,3));
 const uv=[];
 for(let j=0;j<=m;j++)for(let k=0;k<n;k++)uv.push(k/n,j/m*3);
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const tissue=wallMap();
 const wall=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map:tissue,bumpMap:tissue,bumpScale:.048,roughness:.37}));
 scene.add(wall);
 const items=[];
 const cellGeo=new T.SphereGeometry(1,26,18),a=cellGeo.attributes.position;
 for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i);a.setZ(i,z*(.17+.56*(x*x+y*y)));
 }
 cellGeo.computeVertexNormals();
 for(let i=0;i<42;i++){
  const o=new T.Mesh(cellGeo,new T.MeshStandardMaterial({color:0xeb213a,roughness:.37}));
  o.userData.carrier=true;items.push(o);scene.add(o);
 }
 // A sphere and a diamond remain distinguishable without color.
 function markers(count,geometry,color){
  const material=new T.MeshBasicMaterial({color});
  return Array.from({length:count},()=>{const o=new T.Mesh(geometry,material);scene.add(o);return o});
 }
 const oxygen=markers(16,new T.SphereGeometry(.074,12,8),0x72fbff);
 const carbon=markers(5,new T.OctahedronGeometry(.108),0xffd054);
 const fillLight=new T.PointLight(0xfff4ed,4,14,1.25);scene.add(fillLight);
 const crumbs=new T.IcosahedronGeometry(1,1);
 let last='',cap=false,kind='',radius=0;
 const center=t=>[Math.sin(.43*t)*1.18+.3*Math.sin(.7*t),.76*Math.cos(.35*t)];
 // Alveoli and striated muscle fibers are outside the capillary wall.
 const surroundings=new T.Group();scene.add(surroundings);
 const alveoli=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.MeshStandardMaterial({color:0xffbdab,roughness:.6}),216);
 // Rounded, overlapping bundles follow the bend of the capillary. Put the
 // striations across the long axis and stagger the ends of adjacent bundles.
 const fibers=new T.Group();
 const bands=new T.DataTexture(new Uint8Array([
  139,65,66,255, 210,129,120,255, 255,218,196,255, 245,180,158,255,
  208,122,114,255, 190,100,95,255, 209,122,104,255, 193,104,97,255
 ]),1,8);
 bands.colorSpace=T.SRGBColorSpace;bands.wrapT=T.RepeatWrapping;bands.repeat.y=34;
 bands.magFilter=T.LinearFilter;bands.minFilter=T.LinearMipmapLinearFilter;
 bands.generateMipmaps=true;bands.needsUpdate=true;
 const muscle=new T.MeshStandardMaterial({color:0xffb09c,map:bands,roughness:.55});
 for(let k=0;k<5;k++){
   const strand=new T.CapsuleGeometry(.32,12,5,16,40);
   const p=strand.attributes.position;
   for(let i=0;i<p.count;i++){
    const depth=k*10+4+p.getY(i),[x,y]=center(depth);
    p.setXYZ(i,x+p.getX(i),y+p.getZ(i),-depth);
   }
   strand.computeVertexNormals();
   const bundle=new T.InstancedMesh(strand,muscle,14);
   for(let row=0;row<14;row++){
    const a=tau*row/14+.075*(k%2),r=1.53+.055*Math.cos(row*3+k);
    bundle.setMatrixAt(row,new T.Matrix4().makeTranslation(r*Math.cos(a),r*Math.sin(a),0));
    bundle.setColorAt(row,new T.Color(row%2?0xffedde:0xf0b5af));
   }
   fibers.add(bundle);
 }
 const matrix=new T.Object3D();
 for(let i=0;i<216;i++){
   const z=i*.236,angle=i*2.4,[x,y]=center(z);
   const r=.47+.18*Math.sin(i*3.73);
   matrix.position.set(x+1.81*Math.cos(angle),y+1.81*Math.sin(angle),-z);
   matrix.rotation.set(0,0,0);matrix.scale.set(r,r,r);matrix.updateMatrix();alveoli.setMatrixAt(i,matrix.matrix);
 }
 surroundings.add(alveoli,fibers);
 const dark=new T.Color(0x902033),bright=new T.Color(0xfa3541);
 const kinds=['heart','artery','cap','vein','heart','artery','cap','vein'];
 const wallStyle={heart:[4.3,0xab3544],artery:[2.4,0xd35451],cap:[1.12,0xe99fa0],vein:[3.28,0x97566c]};
 const smooth=T.MathUtils.smoothstep;
 function fill(blood,stage){
  const key=blood+'-'+stage;if(key===last)return;last=key;
  kind=blood?kinds[stage]:'gut';cap=kind==='cap';
  surroundings.visible=cap;alveoli.visible=stage===2;fibers.visible=stage===6;
  const style=blood?wallStyle[kind]:[2.8,[0xec927a,0xcf706b,0xe38478,0xee9682,0xc27677,0xd58c82][stage]];
  radius=style[0];const base=new T.Color(style[1]);
  if(wall.material.transparent!==cap){
   wall.material.transparent=cap;wall.material.depthWrite=!cap;wall.material.needsUpdate=true;
  }
  wall.material.side=T.BackSide;
  wall.material.opacity=cap?.32:1;wall.material.bumpScale=kind==='artery'?.009:.048;
  wall.material.roughness=kind==='artery'?.24:.45;
  for(let i=0;i<=m;i++){
   const t=i*.18,[x,y]=center(t);
   for(let j=0;j<n;j++){
    const ang=tau*j/n,u=i*n+j,off=u*3;
    const texture=Math.sin(ang*16+Math.sin(t*2))*Math.sin(t*6.2+ang*3);
    const long=Math.sin(ang*9+2*Math.sin(t*.88+ang*3)),rings=Math.cos((stage===3?5.9:3.1)*t+.82*Math.sin(ang*4+t));
    let fold=stage<3?.24*long+.08*rings:.29*rings+.07*long;
    if(kind==='heart'){
     const rib=Math.max(0,Math.cos(ang*9+t*.7+Math.sin(t*1.8+ang*3)));
     fold=.41*Math.sin(t*1.3+ang*2)-.92*rib**3-.36*Math.cos(ang*4-t);
    }else if(kind==='vein'){
     const valve=Math.max(0,Math.cos(t*1.32+.55*Math.cos(ang*2)))**8;
     fold=.13*long-.98*valve*Math.cos(ang)**2;
    }else if(kind==='artery')fold=.026*long+.035*rings;
    else if(cap)fold=.018*rings;
    const r=radius+fold+texture*(blood?.009:.08);
    attr.set([x+r*Math.cos(ang),y+r*Math.sin(ang),-t],off);
    const q=clamp(.86-.35*fold+(blood?.026:.075)*texture+.035*Math.sin(ang*27+t*11),.36,1.35);
    cols.set([base.r*q,base.g*q,base.b*q],off);
   }
  }
  g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  scene.background=new T.Color(blood?0x300817:0x441826);scene.fog=new T.FogExp2(blood?0x300817:0x441826,cap?.24:.14);
  items.forEach((o,i)=>{o.geometry=blood?cellGeo:crumbs;o.material.color.set(blood?0xe62c3b:stage>=4?0x98533a:[0xffbc48,0xffeb98,0x99bd57][i%3])});
 }
 // Conservative projected bounding box for a sphere, including off-axis
 // perspective and camera zoom. Leave margin below 15% of the viewport.
 const eye=new T.Vector3();
 function resize(o,size,d){
  eye.copy(o.position).applyMatrix4(cam.matrixWorldInverse);
  const z=-eye.z;
  if(z<=.25){o.visible=false;o.scale.setScalar(0);return}
  const p=cam.projectionMatrix.elements;
  const q=Math.sqrt(.14/(p[0]*p[5]*(1+Math.abs(eye.x)/z)*(1+Math.abs(eye.y)/z)));
  const f=Math.min(size,z*q/(1+q))*smooth(z,.25,1.75)*smooth(d,.45,1.45)*(1-smooth(d,12.5,13.45));
  o.scale.setScalar(f);o.visible=f>.001;
 }
 return {scene,cam,clean(){cellGeo.dispose();crumbs.dispose();alveoli.dispose();fibers.children.forEach(o=>o.dispose())},draw(blood,stage,t,aspect,turn,local){
  fill(blood,stage);
  const z=t*27+1.6,[x,y]=center(z),[xx,yy]=center(z+3.4);
  cam.position.set(x,y,-z);cam.lookAt(xx+turn,yy,-z-3.4);cam.aspect=aspect;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  light.position.set(x,y+.35,-z-1.9);light.intensity=cap?4:kind==='heart'?32:15;
  fillLight.position.set(x,y+.2,-z+.3);fillLight.intensity=cap?2:5;
  const saturation=stage===2?local:stage===6?1-local:stage>=3&&stage<=5?1:0;
  items.forEach((o,i)=>{
    if(cap&&i>=10){o.visible=false;return}
    const d=(i*(cap?1.3:5.71)+t*7)%13+.45,b=i*2.39+t*3,[cx,cy]=center(z+d);
    const r=cap?.085:radius*(.16+.46*(.5+.5*Math.cos(i*13+t*3)));
    const outward=!blood&&stage===3&&i%3===0;
    const rr=outward?2.8*((t*10+i*.21)%1):r;
    o.position.set(cx+rr*Math.cos(b),cy+rr*Math.sin(b),-z-d);
    if(outward)o.material.color.set(0xffdf61);
    if(blood)o.material.color.copy(dark).lerp(bright,saturation);
    o.rotation.set(cap?.56+.4*Math.sin(i+t*6):i+2*t,i*.33+t*4,b);
    resize(o,blood?(cap?.59:.36):(stage<2?.22:stage===3?.068:.14)*(1+.32*Math.sin(i)),d);
  });
  function gas(dot,i,isCarbon){
    dot.visible=false;
    if(!blood)return;
    // Twelve oxygen symbols stay in circulation. Only four cross the wall.
    const exchange=isCarbon||i>=12;
    const transfer=isCarbon?1-saturation:saturation;
    if(exchange&&!cap&&transfer===0)return;
    const d=(i*3.77+t*7+(isCarbon?2.1:0))%13+.45;
    const a=i*2.39+t*3+(isCarbon?1.22:0),[cx,cy]=center(z+d);
    const r=cap?.66+(exchange?(1-transfer)*.87:.03*Math.cos(i)):radius*(.26+.4*Math.sin(i*4)**2);
    dot.position.set(cx+r*Math.cos(a),cy+r*Math.sin(a),-z-d);
    resize(dot,.103,d);dot.scale.multiplyScalar(1/.108);
  }
  oxygen.forEach((dot,i)=>gas(dot,i,false));carbon.forEach((dot,i)=>gas(dot,i,true));
 }};
}
function disposeScene(scene){
 const used=new Set();
 scene.traverse(o=>{for(const a of [o.geometry,o.material?.map,o.material])if(a&&!used.has(a)){a.dispose();used.add(a)}});
}
// Dedicated elbow model: only the muscle lesson uses this rig. Coordinates
// are local Three.js units; the humerus stays fixed and the radius/ulna
// and hand share a single hinge. No changes to the atlas anatomy meshes.
function elbowRig(map){
 const rig=new T.Group(),fore=new T.Group();rig.add(fore);fore.position.y=-32;
 const boneMat=new T.MeshStandardMaterial({color:0xffedd0,roughness:.65});
 const tendonMat=new T.MeshStandardMaterial({color:0xe6c7a8,roughness:.75});
 const sphere=new T.SphereGeometry(1,24,16),shaft=new T.CylinderGeometry(1,1,1,12);
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 function shape(parent,geo,mat,name){
  const o=new T.Mesh(geo,mat);o.name=name;parent.add(o);return o;
 }
 function ellipsoid(parent,mat,name,at,scale){
  const o=shape(parent,sphere,mat,name);o.position.copy(at);o.scale.set(...scale);return o;
 }
 function segment(o,a,b,r){
  const delta=b.clone().sub(a);
  o.position.copy(a).lerp(b,.5);o.scale.set(r,delta.length(),r);
  o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());
 }
 function rod(parent,a,b,r,name){
  const o=shape(parent,shaft,boneMat,name);segment(o,a,b,r);return o;
 }
 rod(rig,V(0,-32,0),V(0,60,0),5.2,'humerus');
 ellipsoid(rig,boneMat,'shoulder',V(0,60,0),[8,8,8]);
 ellipsoid(rig,boneMat,'elbow',V(0,-32,0),[7,7,7]);
 for(const side of [-1,1]){
  rod(fore,V(side*3.3,-3,0),V(side*5,-89,0),2.7,side<0?'ulna':'radius');
  ellipsoid(fore,boneMat,'wrist',V(side*5,-89,0),[3.3,4,3.3]);
 }
 ellipsoid(fore,boneMat,'palm',V(0,-101,0),[9,12,3.5]);
 for(let i=0;i<4;i++){
  const x=-7+i*4.7;
  rod(fore,V(x,-109,0),V(x,-125+Math.abs(i-1.5)*3,0),1.8,'finger');
 }
 rod(fore,V(-7,-100,0),V(-16,-112,0),2,'thumb');
 const biceps=shape(rig,sphere,new T.MeshStandardMaterial({color:0xc84643,map,bumpMap:map,bumpScale:.6,roughness:.42}),'biceps');
 const triceps=shape(rig,sphere,new T.MeshStandardMaterial({color:0x9f3545,map,bumpMap:map,bumpScale:.6,roughness:.42}),'triceps');
 const tendons=Array.from({length:10},(_,i)=>shape(rig,shaft,tendonMat,'tendon-'+i));
 const marks={};
 function update(deg){
  const a=deg*pi/180,f=deg/130;
  fore.rotation.x=-a;fore.updateMatrix();
  const attached=p=>p.clone().applyMatrix4(fore.matrix);
  const frontTop=V(0,60,7),backTop=V(0,54,-5.2);
  const bTop=V(0,46,15),bEnd=V(0,-17+25*f,15);
  const tTop=V(0,40,-15),tEnd=V(0,-9-10*f,-15);
  function belly(o,top,end,r){
   o.position.copy(top).lerp(end,.5);o.scale.set(r,top.distanceTo(end)/2,r);
  }
  belly(biceps,bTop,bEnd,6.8+2.3*f);
  belly(triceps,tTop,tEnd,8.7-1.9*f);
  // Anterior radius attachment and posterior olecranon attachment.
  const bLocal=V(3.8,-23,2.7),tLocal=V(-3.4,-8,-2.7);
  const bAnchor=attached(bLocal),tAnchor=attached(tLocal);
  const bGuide=V(6,-23+17*f,12+4*f);
  // Route posterior tendon around the outside of the elbow, rather than
  // cutting through the joint when the ulna rotates.
  const arc=Array.from({length:5},(_,i)=>{
   const angle=a*i/4;
   return V(-4,-32-10*Math.sin(angle),-10*Math.cos(angle));
  });
  const paths=[[frontTop,bTop],[bEnd,bGuide],[bGuide,bAnchor],
    [backTop,tTop],[tEnd,arc[0]],...arc.slice(1).map((p,i)=>[arc[i],p]),[arc[4],tAnchor]];
  paths.forEach(([p,q],i)=>segment(tendons[i],p,q,1.65));
  Object.assign(marks,{angle:deg,bicepsLength:bTop.distanceTo(bEnd),tricepsLength:tTop.distanceTo(tEnd),
   bAnchor,tAnchor,bLocal,tLocal,frontTop,backTop,bTop,bEnd,tTop,tEnd});
 }
 rig.visible=false;update(0);
 return {rig,fore,biceps,triceps,tendons,marks,update};
}
export function mountAtlas(canvas,fail){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
 renderer.autoClear=false;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-400,400,400,-400,1,3000);
 cam.position.z=1400;lights(scene);
 renderer.setClearColor(0x000000,0);
 const body=makeBody(),{root,groups,glass,tubes}=body;scene.add(root);
 const track=new T.Mesh(new T.SphereGeometry(9,18,16),new T.MeshBasicMaterial({color:0xffef84,depthTest:false}));track.renderOrder=9;root.add(track);
 const motion=new T.Group(),guides=new T.Group();root.add(motion,guides);
 const ballGeo=new T.SphereGeometry(1,12,10);
 const balls=Array.from({length:24},()=>{
  const m=new T.Mesh(ballGeo,new T.MeshBasicMaterial({depthTest:false}));m.renderOrder=7;motion.add(m);return m;
 });
 const bloodDots=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
   depthTest:false,depthWrite:false,uniforms:{size:{value:6}},
   vertexShader:'uniform float size;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size;}',
   fragmentShader:'void main(){if(length(gl_PointCoord-vec2(.5))>.5)discard;gl_FragColor=vec4(1.,.86,.33,1.);}'
 }));
 bloodDots.geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(8*3),3).setUsage(T.DynamicDrawUsage));
 bloodDots.visible=false;bloodDots.frustumCulled=false;bloodDots.renderOrder=7;root.add(bloodDots);
 const flowPaths={
 ear:[-1,1].map(s=>spline([[s*38,58,0],[s*22,58,0],[s*14,52,-6]])),
 nose:[spline([[0,64,43],[0,60,30],[0,51,23],[0,47,10]])],
 tongue:[spline([[0,79,42],[0,80,18],[0,71,-3],[0,54,-6]])],
 thyroid:[-1,1].map(s=>spline([[s*7,115,14],[s*14,110,8],[s*15,135,8],[s*7,161,9]])),
 adrenal:[-1,1].map(s=>spline([[s*37,s<0?245:238,-21],[s*25,252,-20],[-7,245,-12],[-7,205,-12]])),
 pituitary:[spline([[0,62,6],[-9,69,7],[-13,96,7],[-14,128,8]])],
 kidney:body.urine.map(spline),bladder:body.urine.map(spline),liver:[spline(body.bile)],bile:[spline(body.bile)],pancreas:[spline(body.juice)],
 lungs:[-1,1].map(s=>spline([...body.inlet,[s*24,175,8],[s*42,195,10]])),
 brain:body.arms.map(arm=>spline([[0,42,-16],...body.cord.slice(0,4),...arm])),
 eye:[-1,1].map(s=>spline([[s*15,56,39],[s*15,56,28],[s*3,55,10],[s*14,44,-25]]))};
 const bases=new Map(Object.values(groups).flatMap(g=>g.children.map(o=>[o,[o.position.clone(),o.scale.clone()]])));
 const ray=new T.Raycaster();
 let w,h,tunnel=null,lastMode='',current=null,elbow=null;
 canvas.addEventListener('webglcontextlost',fail);
 function focusCamera(W,H,center,size,yaw,tilt){
   const span=Math.max(size,size*(size>560?.46:.82)*H/W);
   root.rotation.set(tilt,yaw,0,'YXZ');
   const c=v(center).applyQuaternion(root.quaternion);
   cam.position.set(c.x,c.y,1400);
   cam.top=span/2;cam.bottom=-cam.top;cam.right=cam.top*W/H;cam.left=-cam.right;cam.updateProjectionMatrix();
 }
 // A steady frame for each region lets the marker move across the model.
 // Interpolating by route position also makes scrubbing reversible.
 function locator(model,blood,pos,overview){
   const W=Math.round(Math.min(244,w*.414,h*.51)),H=Math.round(Math.min(h*.47,W*1.12));
   const pts=model.pts,last=pts.length-1;
   function sample(p){
     const n=clamp(p,0,last),i=Math.floor(n);
     return pts[i].clone().lerp(pts[Math.min(i+1,last)],n-i);
   }
   const point=sample(pos);
   const size=overview?(blood?255:415):(blood?99:127);
   const center=blood?[30,180,0]:[0,235,0];
   let yaw=0;
   if(!overview){
     // Reference frames are keyed to the same spline knots as the tube.
     const keys=blood?[[0,0,194],[2,0,194],[5,-31,190],[8,-31,190],[10,0,193],[13,0,193],[15,51,166],[17,96,190],[20,96,190],[22,68,161],[24,6,165],[25,0,193]]:
       [[0,0,110],[2,0,110],[4,0,161],[6,10,235],[9,10,251],[12,0,284],[16,0,313],[41,0,317],[48,0,317],[51,0,355],[53,0,355]];
     const k=pos/16,idx=keys.findIndex(([n])=>n>=k);
     const j=idx===-1?keys.length-1:Math.max(1,idx);
     const a=keys[j-1],b=keys[j];
     const u=clamp((k-a[0])/(b[0]-a[0]),0,1),s=u*u*(3-2*u);
     const anchor=i=>a[i]+s*(b[i]-a[i]);
     const span=Math.max(size,size*.82*H/W);
     // A slightly angled view makes the front-to-back passage through the mouth visible.
     yaw=blood?0:-.65*clamp((4-k)/1.5,0,1);
     const limit=(x,ref,r)=>x-clamp(x-ref,-r,r);
     center[0]=limit(point.x,anchor(1),span*W/H*.34);
     center[1]=limit(-point.y,anchor(2),span*.34);
     center[2]=yaw?20:0;
   }
   renderer.setScissorTest(true);renderer.setScissor(8,8,W,H);renderer.setViewport(8,8,W,H);
   renderer.setClearColor(0x0b2239,1);renderer.clear();renderer.setClearColor(0x000000,0);
   focusCamera(W,H,center,size,yaw,0);
   renderer.render(scene,cam);renderer.setScissorTest(false);
   const xy=p=>{
     const q=sample(p).applyQuaternion(root.quaternion).project(cam);
     return [(1+q.x)*W/2,(1-q.y)*H/2];
   };
   const [x,y]=xy(pos),[x0,y0]=xy(pos-2),[x1,y1]=xy(pos+2);
   const angle=Math.atan2(y1-y0,x1-x0)*180/pi;
   // Stop at a fixed screen length, regardless of vessel size or playback speed.
   const tail=[[x,y]];
   for(let p=pos,len=0;p>0&&len<Math.min(56,W*.35);){
     p=Math.max(0,p-1);
     const [a,b]=tail.at(-1),q=xy(p);
     len+=Math.hypot(a-q[0],b-q[1]);tail.push(q);
   }
   return {W,H,top:h-H-8,x,y,angle,tail:tail.join(' ')};
 }
 function draw(st){
  current=st;
  const {id,t,yaw,pitch,zoom,skin,inside,cat}=st, blood=st.blood,model=tubes[+blood];
  const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H)return;
  const pixelScale=st.hd?(st.moving?1:Math.min(Math.max(1.75,devicePixelRatio),2.5,Math.sqrt(3100000/(W*H)))):.85;
  if(w!==W||h!==H||renderer.getPixelRatio()!==pixelScale){w=W;h=H;renderer.setPixelRatio(pixelScale);renderer.setSize(w,h,false)}
  const selected=cat[id],family=selected[4],whole=id==='all',cross=inside||whole;
  const allMotion=whole&&!inside&&!!st.allMotion,arm=id==='muscle'&&!inside;
  if(elbow)elbow.rig.visible=false;
  glass.uniforms.density.value=inside?.5:skin;
  const key=[id,inside,blood,st.layer,st.isolate].join();
  if(key!==lastMode){
   lastMode=key;
   const renal=!inside&&(id==='kidney'||id==='adrenal');
   for(const [k,g] of Object.entries(groups)){
    if(k==='skin')continue;
    const chosen=family.includes(k);
    let opacity=whole?({bones:.14,muscle:.52,nerves:.62,vessels:.85,lungs:.81,diaphragm:.45}[k]??1):chosen?1:.07;
    if(whole&&st.layer!=='all'){
      const show=st.layer==='stomach'?['mouth','gullet','stomach','small','large','liver','pancreas','bile']:st.layer==='nerves'?['brain','nerves','eye','ear']:cat[st.layer][4];
      opacity=show.includes(k)?1:.045;
    }
    if(inside)opacity=(blood?cat.heart[4]:['mouth','gullet','stomach','small','large']).includes(k)?1:0;
    if(inside&&blood&&['lungs','muscle'].includes(k))opacity=.26;
    if(k==='lungs'&&!inside&&family.includes('airway'))opacity=id==='lungs'?.83:.48;
    if(!cross&&st.isolate&&k!==id)opacity=0;
    if(!cross&&!chosen&&k!=='bones'&&k!=='skin'&&k!=='vessels')opacity=0;
    if(!inside&&id==='heart'&&k==='vessels'&&!st.isolate)opacity=.16;
    if(k==='bones'&&id==='bones'&&!st.isolate)opacity=.86;
    if(!inside&&id==='bones'&&['lungs','heart'].includes(k)&&!st.isolate)opacity=.68;
    if(!cross){
      const routes={brain:['nerves'],nerves:['brain'],lungs:['airway'],diaphragm:['airway','lungs'],
       liver:['bile'],kidney:['bladder'],bladder:['kidney'],adrenal:['vessels'],pituitary:['vessels'],
       thyroid:['vessels'],eye:['nerves'],ear:['nerves'],nose:['nerves'],tongue:['nerves']};
      if(routes[id]?.includes(k))opacity=Math.max(opacity,.22);
    }
    // Preserve the connections needed to interpret the selected organ.
    g.visible=false;
    g.children.forEach(o=>{
      let alpha=opacity;
      if(renal&&(o===body.trunk||o===body.lowerCava))alpha=.86;
      if(renal&&o.userData.iliac)alpha=.45;
      if(!inside&&id==='vessels'&&o===body.arch)alpha=1;
      if(!inside&&id==='bones'&&!st.isolate&&o===body.trunk)alpha=.68;
      if(whole&&!inside&&st.layer==='all'&&o===body.arch)alpha=.85;
      o.visible=alpha>0;
      if(o.visible)g.visible=true;
      const transparent=alpha<1;
      if(o.material.transparent!==transparent){
       o.material.transparent=transparent;
       o.material.needsUpdate=true;
      }
      o.material.opacity=alpha;o.material.depthWrite=!transparent;
      o.renderOrder=alpha<.2?1:2;
    });
   }
  }
  groups.skin.visible=skin>0||inside;
  const wave=.5-.5*Math.cos(t*tau);
  for(const k of ['lungs','diaphragm','heart','bladder','stomach','muscle','brain','thyroid','adrenal']){
    for(const o of groups[k].children){
      const [pos,scale]=bases.get(o);o.position.copy(pos);o.scale.copy(scale);
      if(inside)continue;
      if(allMotion||id==='lungs'||id==='airway'||id==='diaphragm'){
        if(k==='lungs'){o.scale.multiply(new T.Vector3(1+.09*wave,1+.13*wave,1+.12*wave));o.position.y-=wave*4}
        if(k==='diaphragm'){o.position.y-=wave*11;o.scale.y*=1-.5*wave}
      }
      if((allMotion||id==='heart'||id==='vessels')&&k==='heart'&&o.userData.chamber){
       const atrial=o.userData.chamber==='atrium';
       const phase=((st.seconds??0)%.85)/.85;
       const pulse=Math.sin(pi*clamp((phase-(atrial?0:.22))/(atrial?.22:.42),0,1))**2;
       const f=1-(atrial?.13:.105)*pulse;
       const pivot=v(atrial?[4,191,19]:[6,207,23]);
       o.scale.multiplyScalar(f);o.position.sub(pivot).multiplyScalar(f).add(pivot);
      }
      if(k==='bladder'&&(id==='kidney'||id==='bladder')&&o.geometry.type==='SphereGeometry')o.scale.multiplyScalar(.64+.45*t);
      if(id==='stomach'&&k==='stomach'&&o.geometry.type==='BufferGeometry')o.scale.x*=1-.21*wave;
    }
  }
  const source=flowPaths[id]||({nerves:flowPaths.brain,airway:flowPaths.lungs,diaphragm:flowPaths.lungs})[id];
  let at=model.pts[Math.round(t*(model.pts.length-1))];
  const digest=['mouth','gullet','stomach','small','large'].indexOf(id);
  if(!inside&&digest>=0){
   const section=tubes[0].sections[digest];at=tubes[0].pts[Math.round(section.start+t*(section.end-section.start))];
  }
  if(!inside&&id==='vessels')at=tubes[1].pts[Math.round(t*(tubes[1].pts.length-1))];
  track.visible=!inside&&(digest>=0||id==='vessels');
  track.position.copy(at);track.scale.setScalar(.28/Math.sqrt(zoom));
  // Keep a faint path directly under isolated particles, even for a nerve
  // or duct whose destination is normally hidden with the surrounding organs.
  const guideSource=!inside&&st.isolate?source:null;
  if(guides.userData.source!==guideSource){
   disposeScene(guides);guides.clear();guides.userData.source=guideSource;
   for(const path of guideSource||[]){
    const material=new T.MeshBasicMaterial({color:0xb5eefc,transparent:true,opacity:.24,depthWrite:false});
    guides.add(new T.Mesh(new T.TubeGeometry(path,64,1.9,8),material));
   }
  }
  motion.visible=!inside&&!!source;
  if(motion.visible)balls.forEach((o,i)=>{
   const j=i%source.length,breath=source===flowPaths.lungs;
   o.visible=i<source.length*(breath?5:3);
   const f=breath?clamp((wave*1.36-(i>>1)*.09),0,1):(t+i*.329)%1;
   o.position.copy(source[j].getPointAt(f));
   o.material.color.set(breath?(t<.5?0x91fdff:0xffdbc2):source===flowPaths.bile||id==='liver'?0xbef559:0xffdf59);
   o.scale.setScalar(['pituitary','eye','ear','nose','tongue'].includes(id)?1.1:2.5);
  });
  bloodDots.visible=allMotion&&(st.layer==='all'||st.layer==='heart');
  if(bloodDots.visible){
   const pts=tubes[1].pts,attr=bloodDots.geometry.attributes.position;
   for(let i=0;i<8;i++){
    const p=((st.seconds??0)/5.6+i/8)%1*(pts.length-1);
    const at=pts[Math.floor(p)].clone().lerp(pts[Math.min(pts.length-1,Math.floor(p)+1)],p%1);
    attr.setXYZ(i,at.x,at.y,at.z);
   }
   attr.needsUpdate=true;
   bloodDots.material.uniforms.size.value=6*renderer.getPixelRatio();
  }
  if(arm){
   if(!elbow){elbow=elbowRig(groups.muscle.children[0].material.map);root.add(elbow.rig)}
   for(const group of Object.values(groups))group.visible=false;
   track.visible=motion.visible=guides.visible=false;
   elbow.rig.visible=true;elbow.update(clamp(st.angle??(t*130),0,130));
  }else guides.visible=true;
  renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.clear();
  if(inside){
    if(!tunnel)tunnel=lumen();
    const pos=t*(model.pts.length-1);
    const i=model.sections.findIndex(s=>pos<=s.end);
    const sec=model.sections[i];tunnel.cam.zoom=zoom;tunnel.draw(blood,i,t,w/h,yaw*.67,(pos-sec.start)/(sec.end-sec.start));renderer.render(tunnel.scene,tunnel.cam);
    return locator(model,blood,pos,st.overview);
  }else{
    if(whole&&zoom>1)focusCamera(w,h,[0,384-135*Math.min(1,(zoom-1)/1.35),0],804/zoom,yaw,pitch);
    else if(arm)focusCamera(w,h,[0,41,30],238/zoom,yaw,pitch);
    else focusCamera(w,h,selected[2],selected[3]/zoom,yaw,pitch);renderer.render(scene,cam);
  }
 }
 return {draw,project(p){
    const pt=v(p).applyQuaternion(root.quaternion).project(cam);
    return [w*(pt.x+1)/2,h*(1-pt.y)/2];
  },elbowState:()=>elbow,bloodDots,sections:tubes.map(m=>m.sections.map(s=>[s.name,s.start/(m.pts.length-1),s.end/(m.pts.length-1)])),
  pick(x,y){
   if(current.inside||current.id==='muscle')return;
   ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),cam);
   return ray.intersectObjects(body.pickable,false).find(r=>r.object.parent.visible&&r.object.material.opacity>.22)?.object.userData.part;
  },dispose(){canvas.removeEventListener('webglcontextlost',fail);disposeScene(scene);if(tunnel){disposeScene(tunnel.scene);tunnel.clean()}renderer.dispose();renderer.forceContextLoss()}
 };
}
