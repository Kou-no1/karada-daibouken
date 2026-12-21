import * as THREE from "./vendor/three.module.min.js";
import {getExperiment,placements,measure,BASE_SIDE,RADIUS,HEIGHT} from "./surface-model.js";
export function buildSurfaceScene(id){
 const ex=getExperiment(id);if(!ex)throw Error("Unknown experiment");
 const root=new THREE.Group(),objects=[];
 const sphere=new THREE.SphereGeometry(1,16,12),post=new THREE.CylinderGeometry(RADIUS,RADIUS,HEIGHT,20),base=new THREE.BoxGeometry(BASE_SIDE,.08,BASE_SIDE);
 const sphereMat=new THREE.MeshStandardMaterial({color:0xc9827e,roughness:.73}),sideMat=new THREE.MeshStandardMaterial({color:0xb77651,roughness:.73}),topMat=new THREE.MeshStandardMaterial({color:0xe2c4a1,roughness:.8});
 if(id==="villi"){const slab=new THREE.Mesh(base,topMat);slab.position.y=-.49;root.add(slab);}
 const max=Math.max(...ex.conditions);
 for(let i=0;i<max;i++){const o=new THREE.Mesh(id==="alveoli"?sphere:post,id==="alveoli"?sphereMat:[sideMat,topMat,topMat]);root.add(o);objects.push(o);}
 function update(s){
  const p=placements(id,s.n),m=measure(id,s.n);
  for(let i=0;i<objects.length;i++){const o=objects[i];o.visible=i<p.length;if(!o.visible)continue;o.position.set(...p[i].center);o.scale.setScalar(id==="alveoli"?m.radius:1);}
 }
 function dispose(){sphere.dispose();post.dispose();base.dispose();sphereMat.dispose();sideMat.dispose();topMat.dispose();root.clear();}
 return {root,update,dispose};
}
