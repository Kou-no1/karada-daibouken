import * as THREE from "./vendor/three.module.min.js";
import {poseGeometry} from "./model.js";
// Programmatic schematic with fixed geometry allocations. No anatomy asset is implied.
export function buildElbowScene(){
 const root=new THREE.Group(),geometries=[],materials=[],parts={bone:[],flexor:[],extensor:[]};
 const sphere=new THREE.SphereGeometry(1,18,12),cylinder=new THREE.CylinderGeometry(1,1,1,16);
 geometries.push(sphere,cylinder);
 const material=(color,part)=>{const m=new THREE.MeshStandardMaterial({color,roughness:0.72,metalness:0});materials.push(m);parts[part].push(m);return m;};
 const boneMat=material(0xe8d5a3,"bone"),jointMat=material(0x66839a,"bone");
 const fMat=material(0xb44735,"flexor"),eMat=material(0x286c85,"extensor");
 const fTendon=material(0xd7a68c,"flexor"),eTendon=material(0x94b9c8,"extensor");
 function mesh(g,m){const x=new THREE.Mesh(g,m);root.add(x);return x;}
 const upper=mesh(cylinder,boneMat),radius=mesh(cylinder,boneMat),ulna=mesh(cylinder,boneMat);
 const joint=mesh(sphere,jointMat);joint.scale.set(0.16,0.16,0.22);
 const upperEnd=mesh(sphere,boneMat),radiusEnd=mesh(sphere,boneMat),ulnaEnd=mesh(sphere,boneMat);
 for(const x of [upperEnd,radiusEnd,ulnaEnd])x.scale.setScalar(0.13);
 const f=mesh(sphere,fMat),e=mesh(sphere,eMat),ft1=mesh(cylinder,fTendon),ft2=mesh(cylinder,fTendon),et1=mesh(cylinder,eTendon),et2=mesh(cylinder,eTendon);
 const up=new THREE.Vector3(0,1,0);
 function segment(obj,a,b,r,ellipsoid=false){const v=new THREE.Vector3(...a),w=new THREE.Vector3(...b),d=w.clone().sub(v);obj.position.copy(v).add(w).multiplyScalar(.5);obj.quaternion.setFromUnitVectors(up,d.clone().normalize());obj.scale.set(r,d.length()*(ellipsoid?.5:1),r);}
 function at(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
 function muscle(obj,t1,t2,a,b){const x=at(a,b,.14),y=at(a,b,.78);segment(obj,x,y,.15,true);segment(t1,a,x,.038);segment(t2,y,b,.038);}
 function update(angle,part){
  const g=poseGeometry(angle);
  segment(upper,...g.upper,.105);segment(radius,...g.radius,.075);segment(ulna,...g.ulna,.085);
  upperEnd.position.set(...g.upper[1]);radiusEnd.position.set(...g.radius[1]);ulnaEnd.position.set(...g.ulna[1]);
  muscle(f,ft1,ft2,...g.flexor);muscle(e,et1,et2,...g.extensor);
  for(const [id,ms] of Object.entries(parts))for(const m of ms){m.emissive.setHex(part===id?0x5b492a:0x000000);m.emissiveIntensity=part===id?.48:0;}
 }
 function dispose(){for(const g of geometries)g.dispose();for(const m of materials)m.dispose();root.clear();}
 update(0,"all");return {root,update,dispose};
}
