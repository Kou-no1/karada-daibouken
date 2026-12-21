import * as THREE from "./vendor/three.module.min.js";
import {LESSONS} from "./sensory-model.js";
export function buildSensoryScene(id){
 const l=LESSONS[id];if(!l)throw Error("Unsupported 3D lesson");
 const root=new THREE.Group(),groups=new Map(),geos=[],mats=[];
 const sphere=new THREE.SphereGeometry(1,18,12),cyl=new THREE.CylinderGeometry(1,1,1,12),torus=new THREE.TorusGeometry(1,.12,8,24);geos.push(sphere,cyl,torus);
 const mat=(color,transparent=false)=>{const m=new THREE.MeshStandardMaterial({color,roughness:.74,transparent,opacity:transparent?.5:1,side:THREE.DoubleSide});mats.push(m);return m;};
 const main=mat(0x87a8bd),soft=mat(0xc59b94,true),bright=mat(0xe0bc70),dark=mat(0x536e82),green=mat(0x86a995),signal=mat(0xe39a4e);
 const add=(key,g,m,pos,scale,rot)=>{const o=new THREE.Mesh(g,m);o.position.set(...pos);o.scale.set(...scale);if(rot)o.rotation.set(...rot);root.add(o);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);};
 const line=(key,a,b,r,m)=>{const x=new THREE.Vector3(...a),y=new THREE.Vector3(...b),d=y.clone().sub(x),o=new THREE.Mesh(cyl,m);o.position.copy(x).add(y).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());o.scale.set(r,d.length(),r);root.add(o);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);};
 if(id==="nerve"){
  for(let i=0;i<5;i++){const y=(i-2)*.23;line("dendrite",[-1.15,y,0],[-.48,y*.5,0],.035,main);}
  add("soma",sphere,soft,[-.16,0,0],[.48,.38,.32]);add("nucleus",sphere,bright,[-.18,0,.19],[.18,.18,.13]);
  line("axon",[.25,0,0],[2.05,0,0],.075,main);
  for(let i=0;i<4;i++)add("myelin",torus,bright,[.48+i*.38,0,0],[.17,.105,.105],[0,Math.PI/2,0]);
  for(let i=0;i<3;i++)line("terminal",[2.05,0,0],[2.38,(i-1)*.22,0],.035,main);
  add("synapse",sphere,signal,[2.56,0,0],[.13,.22,.22]);
 }else if(id==="eye"){
  add("retina",sphere,soft,[.42,0,0],[.78,.63,.62]);add("cornea",sphere,main,[-.62,0,0],[.30,.58,.58]);
  add("iris",torus,bright,[-.30,0,0],[.26,.36,.36],[0,Math.PI/2,0]);add("pupil",sphere,dark,[-.30,0,.02],[.095,.18,.18]);
  add("lens",sphere,bright,[-.02,0,0],[.20,.33,.25]);line("optic",[.92,0,0],[1.55,0,0],.12,main);
 }else if(id==="ear"){
  add("pinna",torus,main,[-1.28,0,0],[.40,.56,.16],[0,0,.2]);line("canal",[-1.02,0,0],[-.52,0,0],.11,dark);
  add("tympanum",torus,bright,[-.44,0,0],[.20,.28,.10],[0,Math.PI/2,0]);line("ossicles",[-.38,0,0],[.08,.05,0],.055,signal);
  add("cochlea",torus,bright,[.52,-.13,0],[.38,.38,.13],[0,0,1.2]);add("vestibule",torus,green,[.48,.36,0],[.30,.30,.11],[0,0,.6]);
  line("auditory",[.82,-.08,0],[1.45,-.08,0],.10,main);
 }
 const origins=new Map([...groups].map(([k,a])=>[k,a.map(o=>o.position.clone())]));
 function update(s){for(const [id,a] of groups)for(let i=0;i<a.length;i++){const o=a[i];o.position.copy(origins.get(id)[i]);o.material.emissive.setHex(s.selected===id?0x423313:0);o.material.emissiveIntensity=s.selected===id?.45:0;}}
 function dispose(){geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());root.clear();}
 return {root,update,dispose};
}
