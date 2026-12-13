// Small reusable local viewport adapter; no lesson-specific state.
import * as THREE from "./vendor/three.module.min.js";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createViewport(host,root,onError){
 let renderer=null,observer=null,destroyed=false,ready=false,failed=false;
 const camera=new THREE.PerspectiveCamera(40,1,0.1,60);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xeaf3f7);
 scene.add(new THREE.HemisphereLight(0xffffff,0x64748b,2.3));
 const light=new THREE.DirectionalLight(0xffffff,2.6);light.position.set(4,5,6);scene.add(light);
 const fill=new THREE.DirectionalLight(0xbedaf0,0.8);fill.position.set(-4,1,-3);scene.add(fill);
 scene.add(root);
 let az=0.25,el=0.12,dist=5.8,quality="low";
 const points=new Map(),events=new AbortController();
 const reset=()=>{az=0.25;el=0.12;dist=5.8;};
 function draw(){
  if(destroyed||failed)return;
  const width=Math.max(1,Math.floor(host.clientWidth)),height=Math.max(1,Math.floor(host.clientHeight));
  renderer.setPixelRatio(Math.min(quality==="low"?1:1.5,window.devicePixelRatio||1));
  renderer.setSize(width,height,false);
  camera.aspect=width/height;camera.updateProjectionMatrix();
  camera.position.set(dist*Math.cos(el)*Math.sin(az),0.04+dist*Math.sin(el),dist*Math.cos(el)*Math.cos(az));
  camera.lookAt(0,0.04,0);renderer.render(scene,camera);
 }
 function safeDraw(){try{draw();}catch(e){if(!ready)throw e;if(!failed&&!destroyed){failed=true;onError("3Dの描画を続けられないため2D表示に切り替えました。");}}}
 function move(x,y){az+=x;el=clamp(el+y,-1.25,1.25);safeDraw();}
 function zoom(f){dist=clamp(dist*f,3.2,9.5);safeDraw();}
 function view(name){if(name==="front"){az=0;el=0;}else if(name==="back"){az=Math.PI;el=0;}else if(name==="side"){az=Math.PI/2;el=0;}else if(name==="top"){az=0;el=1.15;}else reset();safeDraw();}
 function cleanup(){
  if(destroyed)return;destroyed=true;events.abort();observer?.disconnect();points.clear();
  if(renderer){renderer.domElement.remove();renderer.dispose();try{renderer.forceContextLoss();}catch{}}
 }
 try{
  renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"low-power"});
  const canvas=renderer.domElement;canvas.className="kd-three-canvas";canvas.tabIndex=0;
  canvas.setAttribute("aria-label","3D模型。矢印キーで回転、プラス・マイナスで拡大縮小、Homeで視点を戻す。");
  host.append(canvas);
  const listen=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal:events.signal});
  listen(canvas,"webglcontextlost",e=>{e.preventDefault();if(!destroyed&&!failed){failed=true;onError("3Dの描画機能が停止したため2D表示に切り替えました。");}});
  listen(canvas,"pointerdown",e=>{points.set(e.pointerId,[e.clientX,e.clientY]);try{canvas.setPointerCapture(e.pointerId);}catch{}});
  listen(canvas,"pointermove",e=>{
   const prev=points.get(e.pointerId);if(!prev)return;
   if(points.size===2){const other=[...points].find(([id])=>id!==e.pointerId)?.[1];if(other){const a=Math.hypot(prev[0]-other[0],prev[1]-other[1]),b=Math.hypot(e.clientX-other[0],e.clientY-other[1]);if(a>5&&b>5)zoom(a/b);}}
   else if(points.size===1)move((e.clientX-prev[0])*0.008,(e.clientY-prev[1])*0.008);
   points.set(e.pointerId,[e.clientX,e.clientY]);
  });
  for(const name of ["pointerup","pointercancel","lostpointercapture"])listen(canvas,name,e=>points.delete(e.pointerId));
  listen(canvas,"keydown",e=>{const keys={ArrowLeft:()=>move(-0.2,0),ArrowRight:()=>move(0.2,0),ArrowUp:()=>move(0,0.2),ArrowDown:()=>move(0,-0.2),"+":()=>zoom(0.85),"=":()=>zoom(0.85),"-":()=>zoom(1.18),Home:()=>view("reset")};if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]();}});
  if(typeof ResizeObserver==="function"){observer=new ResizeObserver(safeDraw);observer.observe(host);}else listen(window,"resize",safeDraw);
  draw();ready=true;
  return {render:safeDraw,rotate:move,zoom,view,setQuality:v=>{quality=v==="standard"?"standard":"low";safeDraw();},stats:()=>({triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,dpr:renderer.getPixelRatio(),azimuth:az,elevation:el,distance:dist}),destroy:cleanup};
 }catch(error){cleanup();throw error;}
}
