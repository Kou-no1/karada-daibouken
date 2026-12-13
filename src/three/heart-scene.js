import * as THREE from "./vendor/three.module.min.js";
import {POSITIONS,CHAMBERS,VALVES,currentNode,nextNode,currentValve} from "./heart-model.js";
// Deliberately schematic spatial circuit, not registered anatomical geometry.
export function buildHeartScene(route){
 const root=new THREE.Group(),geometries=[],materials=[],front=[],partMeshes=new Map(),links=[],dots=new Map();
 const v=id=>new THREE.Vector3(...POSITIONS[id]);
 const geometry=g=>{geometries.push(g);return g;};
 const mat=(color,extra={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.75,...extra});materials.push(m);return m;};
 const sphere=geometry(new THREE.SphereGeometry(1,14,10)),halfBack=geometry(new THREE.SphereGeometry(1,20,12,Math.PI,Math.PI)),halfFront=geometry(new THREE.SphereGeometry(1,20,12,0,Math.PI)),tube=geometry(new THREE.CylinderGeometry(1,1,1,8)),cone=geometry(new THREE.ConeGeometry(.065,.15,8)),ring=geometry(new THREE.TorusGeometry(.12,.025,8,16));
 const high=mat(0xb74439),low=mat(0x486d99),exchange=mat(0x888b70),wall=mat(0xb97c75,{side:THREE.DoubleSide}),valveMat=mat(0xc9b689),active=mat(0xe6b82c,{emissive:0x4c3500}),tokenMat=mat(0xa12429,{emissive:0x340000});
 const up=new THREE.Vector3(0,1,0),normal=new THREE.Vector3(0,0,1);
 function mesh(g,m,pos){const o=new THREE.Mesh(g,m);if(pos)o.position.copy(pos);root.add(o);return o;}
 function mid(a,b,f=.5){return a.clone().lerp(b,f);}
 function orient(o,a,b,axis=up){o.quaternion.setFromUnitVectors(axis,b.clone().sub(a).normalize());}
 function colorFor(node){return node.oxygen==="low"?low:node.oxygen==="high"?high:exchange;}
 for(let i=0;i<route.length;i++){
  const n=route[i],to=route[(i+1)%route.length],a=v(n.id),b=v(to.id),m=colorFor(n);
  const o=mesh(tube,m,mid(a,b));orient(o,a,b);o.scale.set(.035,a.distanceTo(b),.035);
  const arrow=mesh(cone,m,mid(a,b,.7));orient(arrow,a,b);
  links.push({from:n.id,base:m,objects:[o,arrow]});
  const dot=mesh(sphere,m,a);dot.scale.setScalar(.085);dots.set(n.id,{dot,base:m});
 }
 for(const id of CHAMBERS){
  const p=v(id),back=mesh(halfBack,wall,p),face=mesh(halfFront,wall,p);
  const y=id.endsWith("v")?.38:.30;
  for(const o of [back,face])o.scale.set(.34,y,.30);
  front.push(face);partMeshes.set(id,[back,face]);
 }
 for(const val of VALVES){const a=v(val.from),b=v(val.to),o=mesh(ring,valveMat,mid(a,b,.43));orient(o,a,b,normal);partMeshes.set(val.id,[o]);}
 const septum=mesh(tube,wall,new THREE.Vector3(0,.03,-.03));septum.scale.set(.045,1.35,.045);
 const token=mesh(sphere,tokenMat);token.scale.set(.13,.10,.13);
 function update(s){
  const n=currentNode(route,s),next=nextNode(route,s),val=currentValve(route,s);
  for(const o of front)o.visible=!s.cut;
  for(const [id,meshes] of partMeshes)for(const o of meshes)o.material=s.part===id||val?.id===id?active:CHAMBERS.includes(id)?wall:valveMat;
  for(const x of links)for(const o of x.objects)o.material=x.from===n.id?active:x.base;
  for(const [id,x] of dots)x.dot.material=id===n.id?active:x.base;
  token.position.copy(v(n.id)).add(new THREE.Vector3(0,0,.38));
  tokenMat.color.setHex(n.oxygen==="low"?0x6e1925:0xc33538);
 }
 function dispose(){for(const g of geometries)g.dispose();for(const m of materials)m.dispose();root.clear();}
 return {root,update,dispose};
}
