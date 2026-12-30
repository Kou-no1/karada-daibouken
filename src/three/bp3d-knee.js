import * as T from './vendor/three.module.min.js';

// The arm's quantized keyframe scheme, with deflate and inter-frame deltas.
async function loadKnee(){
 const response=await fetch(new URL('../../assets/bp3d-knee/knee.bin',import.meta.url));
 if(!response.ok)throw new Error('Missing knee data');
 const stream=response.body.pipeThrough(new DecompressionStream('deflate'));
 const buffer=await new Response(stream).arrayBuffer();
 const size=new DataView(buffer).getUint32(0,true), start=size+4;
 const d=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)));
 for(const p of d.parts){
  p.index=new Uint16Array(buffer,start+p.indices,3*p.faces);
  const n=3*p.n;
  const frame=new Int32Array(n), velocity=new Int32Array(n);
  const get=k=>{
   const delta=new Int16Array(buffer,start+p.position+2*k*n,n);
   return Float32Array.from(delta,(x,i)=>(frame[i]+=(k===0 ? x : (velocity[i]+=x)))*d.scale);
  };
  if(p.tendon!==undefined){
   p.weights=new Uint8Array(buffer,start+p.tendon,p.n);
   p.frames=d.shin.map((_,k)=>get(k));
   p.original=p.frames[0];
  } else p.original=get(0);
 }
 return d;
}

// Adapted from src/three/bp3d-arm.js. No changes to the atlas or its data.
export async function createKnee(renderer){
 const d=await loadKnee();
 const scene=new T.Scene(),camera=new T.OrthographicCamera(),rig=new T.Group(),shin=new T.Group(),cap=new T.Group();
 scene.add(rig);rig.add(shin,cap);
 const center=new T.Vector3(58,54,-120);
 scene.add(new T.HemisphereLight(0xe6f8ff,0x556070,2.0));
 function light(color,intensity,pos){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)}
 light(0xffead2,2.8,[-370,490,600]);light(0xc9e8ff,1.5,[350,220,-360]);light(0xffe5d6,.7,[-450,-180,-300]);
 const bones=[],muscles=[],references=[];

 let lastAngle=-1;
 function material(kind){
  const muscle=kind==='front'||kind==='back',m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:muscle?.68:.83,metalness:0});
  // Object-space texture uses the undeformed source coordinates so fibers do not swim.
  m.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 originPos; varying vec3 texturePos;').replace('#include <begin_vertex>','#include <begin_vertex>\ntexturePos=originPos;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 texturePos;').replace('#include <color_fragment>','#include <color_fragment>\n'+(muscle?
   'float strands=sin(texturePos.x*3.2+sin(texturePos.z*1.8)*0.8+texturePos.y*0.018)*0.5+0.5; float fine=sin(texturePos.z*5.9+sin(texturePos.x*2.2)*1.7)*0.5+0.5; diffuseColor.rgb*=0.89+0.07*strands+0.035*fine;':
   'float grain=sin(texturePos.x*2.1+sin(texturePos.z*3.8+texturePos.y*1.9))*sin(texturePos.y*4.2)*0.5+0.5; diffuseColor.rgb*=0.94+0.07*grain;'));
  };m.customProgramCacheKey=()=>kind;return m
 }
 // Fixed 0-degree muscles are rendered to a union silhouette. A
 // screen-space stroke has a constant readable width even when rotating
 // or zooming; overlapping muscle heads do not create internal mesh lines.
 const referenceScene=new T.Scene(),strokeScene=new T.Scene(),strokeCamera=new T.Camera();
 const referenceMaterial=new T.ShaderMaterial({
  side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.MaxEquation,
  blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true,depthTest:false,
  vertexShader:`attribute float tendon; varying vec2 belly;
   void main(){belly=vec2(position.y,tendon);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 belly;
   void main(){
    float strength=smoothstep(90.,140.,belly.x)*(1.-smoothstep(285.,340.,belly.x));
    strength*=1.-smoothstep(.02,.18,belly.y);
    gl_FragColor=vec4(strength);
   }`
 });
 const mask=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false});
 const strokeMaterial=new T.ShaderMaterial({
  uniforms:{maskTex:{value:mask.texture},texel:{value:new T.Vector2(1,1)},radius:{value:1.4}},
  transparent:true,depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader:`uniform sampler2D maskTex;uniform vec2 texel;uniform float radius;varying vec2 vUv;
  void main(){
   float center=texture2D(maskTex,vUv).r,outer=center,inner=center;
   for(int i=0;i<12;i++){
    float a=float(i)*0.5235987756;vec2 dir=vec2(cos(a),sin(a))*texel;
    outer=max(outer,texture2D(maskTex,vUv+dir*radius).r);
    inner=min(inner,texture2D(maskTex,vUv+dir*(radius*0.50)).r);
   }
   float line=smoothstep(0.08,0.78,outer-inner);
   gl_FragColor=vec4(0.45,0.95,1.0,max(center*0.055,line*0.98));
  }`
 });
 const stroke=new T.Mesh(new T.PlaneGeometry(2,2),strokeMaterial);stroke.frustumCulled=false;strokeScene.add(stroke);

 const mats=Object.fromEntries(['front','back','fixed','shin','cap'].map(k=>[k,material(k)]));
 for(const p of d.parts){
  const original=p.original,isMuscle=!!p.frames,g=new T.BufferGeometry(),position=original.slice(),index=p.index;
  g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('originPos',new T.BufferAttribute(original,3));g.setIndex(new T.BufferAttribute(index,1));
  const colors=new Float32Array(position.length),tendon=p.weights;
  const base=new T.Color(p.kind==='front'?0xce4931:p.kind==='back'?0x96355d:0xe0d1b8),end=new T.Color(0xeedcc2);
  for(let i=0;i<p.n;i++){
   const c=base.clone();if(isMuscle)c.lerp(end,tendon[i]/255);
   colors.set([c.r,c.g,c.b],i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();
  const m=new T.Mesh(g,mats[p.kind]);m.name='FJ'+p.id;m.frustumCulled=false;(p.kind==='shin'?shin:p.kind==='cap'?cap:rig).add(m);
  if(isMuscle){
   const frames=p.frames;
   muscles.push({p,m,frames,index});
   const refGeometry=new T.BufferGeometry();
   refGeometry.setAttribute('position',new T.BufferAttribute(frames[0].slice(),3));
   refGeometry.setAttribute("tendon",new T.BufferAttribute(tendon,1,true));
   refGeometry.setIndex(new T.BufferAttribute(index,1));refGeometry.computeVertexNormals();
   const ref=new T.Mesh(refGeometry,referenceMaterial);ref.name='0-degree-reference-'+p.id;
   ref.frustumCulled=false;ref.visible=false;ref.renderOrder=4;referenceScene.add(ref);references.push(ref);
  }
  else bones.push(m)
 }

 function draw(st,w,h){
  const angle=Math.max(0,Math.min(130,st.angle??st.t*130));
  if(angle!==lastAngle){
   const idx=Math.min(d.shin.length-2,Math.floor(angle/d.step)),f=angle/d.step-idx;
   for(const [group,poses] of [[shin,d.shin],[cap,d.cap]]){
    const a=poses[idx],b=poses[idx+1],value=k=>a[k]+(b[k]-a[k])*f;
    group.rotation.x=value(0)*Math.PI/180;
    group.position.set(value(1),value(2),value(3));
   }
   for(const {m,frames} of muscles){
    const pos=m.geometry.attributes.position,a=frames[idx],b=frames[idx+1];
    for(let i=0;i<pos.array.length;i++)pos.array[i]=a[i]+(b[i]-a[i])*f;
    pos.needsUpdate=true;m.geometry.computeVertexNormals();
   }
   lastAngle=angle;
  }
  for(const {m} of muscles)m.visible=!st.boneOnly;
  const compare=!!st.compare&&!st.boneOnly;
  for(const ref of references)ref.visible=compare;
  const a=w/h,span=Math.max(1120,905/a)/st.zoom;
  camera.left=-span*a/2;camera.right=span*a/2;camera.top=span/2;camera.bottom=-span/2;
  camera.near=1;camera.far=4000;camera.updateProjectionMatrix();
  const yaw=st.yaw,pitch=st.pitch;
  center.z=-82/st.zoom;
  camera.position.copy(center).add(new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(1500));camera.lookAt(center);
  const tone=renderer.toneMapping,exposure=renderer.toneMappingExposure,reset=renderer.info.autoReset;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;renderer.info.autoReset=false;renderer.info.reset();
  try{
   if(compare){
    const size=renderer.getDrawingBufferSize(new T.Vector2());
    if(mask.width!==size.x||mask.height!==size.y)mask.setSize(size.x,size.y);
    strokeMaterial.uniforms.texel.value.set(1/size.x,1/size.y);
    strokeMaterial.uniforms.radius.value=(w>=600?2:1.4)*renderer.getPixelRatio();
    renderer.setRenderTarget(mask);renderer.clear();renderer.render(referenceScene,camera);renderer.setRenderTarget(null);
   }
   renderer.clear();renderer.render(scene,camera);
   if(compare)renderer.render(strokeScene,strokeCamera);
  }finally{
   renderer.setRenderTarget(null);renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;renderer.info.autoReset=reset;
  }
 }
 function dispose(){
  const used=new Set();
  for(const s of [scene,referenceScene,strokeScene])s.traverse(o=>{
   for(const item of [o.geometry,o.material])if(item&&!used.has(item)){item.dispose();used.add(item)}
  });
  mask.dispose();
 }
 function label(kind,w,h){
  const back=kind==='back', sign=back?-1:1;
  const pos=muscles.find(({p})=>p.id===(back?1395:1433)).m.geometry.attributes.position;
  let best=-Infinity,index=0;
  for(let i=0;i<pos.count;i++){
   const score=sign*pos.getZ(i)-Math.abs(pos.getY(i)-215);
   if(score>best){best=score;index=i}
  }
  const v=new T.Vector3().fromBufferAttribute(pos,index).project(camera);
  return [(1+v.x)*w/2,(1-v.y)*h/2];
 }
 return {rig,shin,cap,muscles,bones,camera,draw,dispose,label};
}
