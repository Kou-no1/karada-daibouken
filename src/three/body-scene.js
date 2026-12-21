import * as THREE from "./vendor/three.module.min.js";
import {PARTS,shapeColor} from "./body-model.js";
export function buildBodyScene(){
 const root=new THREE.Group(),groups=new Map(),mats=[];
 const ellipsoid=new THREE.SphereGeometry(1,14,10),cylinder=new THREE.CylinderGeometry(1,1,1,8),up=new THREE.Vector3(0,1,0);
 for(const p of PARTS){
  const group=new THREE.Group();group.name=p.id;
  const material=new THREE.MeshStandardMaterial({color:shapeColor(p),roughness:.78});mats.push(material);
  for(const shape of p.shapes){
   const mesh=new THREE.Mesh(shape.kind==="ellipsoid"?ellipsoid:cylinder,material);
   if(shape.kind==="ellipsoid"){mesh.position.set(...shape.c);mesh.scale.set(...shape.s);}
   else{const a=new THREE.Vector3(...shape.a),b=new THREE.Vector3(...shape.b),d=b.clone().sub(a);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,d.clone().normalize());mesh.scale.set(shape.r,d.length(),shape.r);}
   group.add(mesh);
  }
  root.add(group);groups.set(p.id,{group,material,layer:p.layer});
 }
 function update(state){for(const [id,x] of groups){x.group.visible=state.layers.includes(x.layer);x.material.emissive.setHex(state.selected===id?0x554010:0);x.material.emissiveIntensity=state.selected===id?.8:0;}}
 function dispose(){ellipsoid.dispose();cylinder.dispose();for(const m of mats)m.dispose();root.clear();}
 return {root,update,dispose};
}
