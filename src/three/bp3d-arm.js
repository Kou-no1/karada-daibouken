import * as T from './vendor/three.module.min.js';
import d from './bp3d-arm-data.js';
// Geometry and deformation frames from approved prototype d3212c2.
// This isolated scene shares the atlas renderer but not its lights or transforms.
export function createBp3dArm(renderer){
 const buf=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer;
 const decode=s=>Float32Array.from(new Int16Array(buf(s)),v=>v*d.scale);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(),rig=new T.Group(),root=rig,fore=new T.Group();
 scene.add(root);root.add(fore);fore.position.fromArray(d.center);
 scene.add(new T.HemisphereLight(0xe6f8ff,0x556070,2.0));
 function light(color,intensity,pos){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)}
 light(0xffead2,2.8,[330,440,550]);light(0xc9e8ff,1.5,[-300,200,-300]);light(0xffe5d6,.7,[50,-200,400]);
 const bones=[],muscles=[],references=[];
 const axis=new T.Vector3(...d.axis),center=new T.Vector3(0,-34,100);
 let lastAngle=-1;
 function material(kind){
  const muscle=kind==='biceps'||kind==='triceps',m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:muscle?.68:.83,metalness:0});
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
 const referenceMaterial=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:T.DoubleSide});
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

 const mats=Object.fromEntries(['biceps','triceps','fixed','forearm'].map(k=>[k,material(k)]));
 for(const p of d.parts){
  const original=decode(p.position),isMuscle=!!p.frames,g=new T.BufferGeometry(),position=original.slice(),index=new Uint16Array(buf(p.indices));
  if(p.kind==='forearm')for(let i=0;i<position.length;i++)position[i]-=d.center[i%3];
  g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('originPos',new T.BufferAttribute(original,3));g.setIndex(new T.BufferAttribute(index,1));
  const colors=new Float32Array(position.length),tendon=isMuscle?new Uint8Array(buf(p.tendon)):null;
  const base=new T.Color(p.kind==='biceps'?0xb44b40:p.kind==='triceps'?0x913b3e:0xe0d1b8),end=new T.Color(0xe5d6bd);
  for(let i=0;i<p.vertices;i++){
   const c=base.clone();if(isMuscle)c.lerp(end,tendon[i]/255);
   colors.set([c.r,c.g,c.b],i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();
  const m=new T.Mesh(g,mats[p.kind]);m.name=p.name;m.frustumCulled=false;(p.kind==='forearm'?fore:root).add(m);
  if(isMuscle){
   const frames=p.frames.map(decode);
   muscles.push({p,m,frames,index});
   const refGeometry=new T.BufferGeometry();
   refGeometry.setAttribute('position',new T.BufferAttribute(frames[0].slice(),3));
   refGeometry.setIndex(new T.BufferAttribute(index,1));refGeometry.computeVertexNormals();
   const ref=new T.Mesh(refGeometry,referenceMaterial);ref.name='0-degree-reference-'+p.id;
   ref.frustumCulled=false;ref.visible=false;ref.renderOrder=4;referenceScene.add(ref);references.push(ref);
  }
  else bones.push(m)
 }

 function draw(st,w,h){
  const angle=Math.max(0,Math.min(130,st.angle??st.t*130));
  if(angle!==lastAngle){
   fore.quaternion.setFromAxisAngle(axis,(12-angle)*Math.PI/180);
   const idx=Math.min(d.angles.length-2,Math.floor(angle/5)),f=(angle-d.angles[idx])/5;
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
  const a=w/h,span=Math.max(820,820*.95/a)/st.zoom;
  camera.left=-span*a/2;camera.right=span*a/2;camera.top=span/2;camera.bottom=-span/2;
  camera.near=1;camera.far=4000;camera.updateProjectionMatrix();
  const yaw=st.yaw,pitch=st.pitch;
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
 function label(kind,w,h){
  // Name labels follow the belly, not a fixed screen location.
  let x=0,y=0,z=0,n=0;
  for(const {m,p} of muscles)if(p.kind===kind){
   const a=m.geometry.attributes.position.array;
   for(let i=0;i<a.length;i+=3)if(a[i+1]>80&&a[i+1]<195){x+=a[i];y+=a[i+1];z+=a[i+2];n++}
  }
  const point=new T.Vector3(x/n,y/n,z/n).project(camera);
  return [w*(point.x+1)/2,h*(1-point.y)/2];
 }
 function dispose(){
  const used=new Set();
  for(const s of [scene,referenceScene,strokeScene])s.traverse(o=>{
   for(const item of [o.geometry,o.material])if(item&&!used.has(item)){item.dispose();used.add(item)}
  });
  mask.dispose();
 }
 return {rig,fore,muscles,bones,references,camera,draw,label,dispose,source:d};
}
