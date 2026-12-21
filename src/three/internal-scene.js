import * as THREE from "./vendor/three.module.min.js";
export function buildInternalScene(id){
 const root=new THREE.Group(),groups=new Map(),geos=[],mats=[];
 const sphere=new THREE.SphereGeometry(1,18,12),cylinder=new THREE.CylinderGeometry(1,1,1,12),torus=new THREE.TorusGeometry(1,.12,8,24);geos.push(sphere,cylinder,torus);
 const colors=id==="kidney"?{outer:0xb87569,inner:0xc99b74,pelvis:0xe2d3a5,blood:0x9b5559,tubule:0x739eaa,filter:0xc77c65}:{membrane:0x8bb7c0,cytoplasm:0xc8d9ad,nucleus:0x776a9e,mito:0xc87956,rough:0x789da5,smooth:0x87bba9,golgi:0xd0a56e,ribo:0x52677f,lyso:0xa07d9f};
 const material=c=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.78,transparent:c===colors.membrane,opacity:c===colors.membrane?.72:1,side:THREE.DoubleSide});mats.push(m);return m;};
 const M=Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,material(v)]));
 const add=(id,shape,mat,pos,scale,rot)=>{const o=new THREE.Mesh(shape==="cylinder"?cylinder:shape==="torus"?torus:sphere,mat);o.position.set(...pos);o.scale.set(...scale);if(rot)o.rotation.set(...rot);root.add(o);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(o);};
 if(id==="kidney"){
 add("kidney-overview","sphere",M.outer,[0,0,0],[.85,1.12,.46]);add("kidney-overview","sphere",M.inner,[.05,-.03,.16],[.68,.86,.34]);add("kidney-overview","sphere",M.pelvis,[.34,-.04,.31],[.25,.43,.18]);add("kidney-overview","cylinder",M.pelvis,[.52,-.70,.32],[.10,.62,.10],[0,0,-.1]);add("kidney-overview","cylinder",M.blood,[-.64,.18,.28],[.07,.75,.07]);
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;add("glomerulus","torus",M.filter,[-.2+Math.cos(a)*.10,.2+Math.sin(a)*.10,.1],[.17,.14,.06],[Math.PI/2,0,a]);}
 add("capsule","sphere",M.outer,[-.2,.2,-.02],[.35,.35,.10]);add("tubule","cylinder",M.tubule,[.18,-.32,.12],[.08,.78,.08],[0,0,.5]);add("tubule","cylinder",M.tubule,[0,-.68,.12],[.08,.4,.08],[0,0,-.2]);add("capillaries","torus",M.blood,[.28,-.32,-.08],[.3,.42,.06],[Math.PI/2,0,.5]);add("collecting","cylinder",M.pelvis,[.48,-.35,.18],[.06,.64,.06],[0,0,-.1]);
 }else{
 add("membrane","sphere",M.membrane,[0,0,0],[1.22,.86,.76]);add("cytoplasm","sphere",M.cytoplasm,[0,0,0],[1.12,.77,.68]);add("nucleus","sphere",M.nucleus,[-.38,.07,.08],[.38,.43,.39]);add("mitochondria","sphere",M.mito,[.43,.23,.2],[.30,.13,.14],[0,0,.55]);add("mitochondria","sphere",M.mito,[.3,-.4,-.17],[.25,.11,.12],[0,0,-.6]);add("rough-er","torus",M.rough,[-.33,.45,-.12],[.34,.16,.07],[Math.PI/2,.2,.5]);add("rough-er","torus",M.rough,[-.45,-.37,-.18],[.30,.13,.06],[Math.PI/2,.1,-.3]);add("smooth-er","torus",M.smooth,[.35,.57,-.18],[.32,.15,.06],[Math.PI/2,.4,-.5]);for(let i=0;i<4;i++)add("golgi","cylinder",M.golgi,[.55-i*.035,-.02+i*.12,.18],[.25,.035,.05],[0,0,-.24]);for(let i=0;i<14;i++){const a=i*Math.PI*2/14;add("ribosome","sphere",M.ribo,[.76*Math.cos(a),.48*Math.sin(a),.18],[.035,.035,.035]);}add("lysosome","sphere",M.lyso,[.68,-.34,-.12],[.12,.12,.12]);
 }
 const origins=new Map([...groups].map(([k,arr])=>[k,arr.map(o=>o.position.clone())]));
 function update(s){for(const [id,arr] of groups){const visible=s.id!=="kidney"||s.stage==="overview"?id==="kidney-overview":id!=="kidney-overview";for(let i=0;i<arr.length;i++){const o=arr[i],p=origins.get(id)[i];o.visible=visible;o.position.copy(p);if(s.exploded&&s.id==="cell")o.position.add(new THREE.Vector3(p.x*.15,p.y*.15,.12));o.material.emissive.setHex(s.selected===id?0x40351d:0);o.material.emissiveIntensity=s.selected===id?.4:0;}}}
 function dispose(){geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());root.clear();}
 return {root,update,dispose};
}
