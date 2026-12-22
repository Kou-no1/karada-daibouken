const {launch,fixture}=require('./atlas-harness.cjs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await launch();
 try{
  const {p,close}=await fixture(browser);
  const measurements=await p.evaluate(async()=>{
   const T=await import('./src/three/vendor/three.module.min.js');
   shot();
   const {root,groups}=api.body;
   const mesh=id=>root.getObjectByName(id);
   const tube=id=>mesh(id).geometry.parameters;
   const cord=tube('spinal-cord'),points=cord.path.getPoints(2000);
   const vertebrae=Array.from({length:26},(_,i)=>mesh('vertebra-'+i));
   const back=[0,3].flatMap(i=>{
    const pos=groups.skin.children[i].geometry.attributes.position;
    const segments=[];
    for(let j=36;j+48<pos.count;j+=48)segments.push([pos.getY(j),pos.getZ(j),pos.getY(j+48),pos.getZ(j+48)]);
    return segments;
   });
   let clearance=Infinity,skin=Infinity;
   for(const {y,z} of points){
    const bone=vertebrae.reduce((a,b)=>Math.abs(a.position.y-y)<Math.abs(b.position.y-y)?a:b);
    if(y<=vertebrae[0].position.y+5)clearance=Math.min(clearance,bone.position.z-bone.scale.z-z-cord.radius);
    const rear=Math.min(...back.filter(([a,,b])=>a>=y&&y>=b).map(([a,x,b,w])=>x+(w-x)*(y-a)/(b-a)));
    skin=Math.min(skin,z-cord.radius-rear);
   }
   const aorta=tube('aorta'),cava=tube('inferior-cava').path;
   // Both parts must share the same tube and reach the original landmarks.
   const a=aorta.path,at=i=>a.getPoint(i/(a.points.length-1));
   const gap=at(6).distanceTo(new T.Vector3(7,-179,-10));
   // Inspect the rendered rings and inherited visibility, not just path metadata.
   const arch=mesh('aortic-arch'),down=mesh('aorta'),vein=mesh('inferior-cava');
   const opacity=o=>o&&o.visible&&o.parent.visible?o.material.opacity:0;
   const ring=(o,key,i)=>{
    const attr=o.geometry.attributes[key];
    return new T.Vector3().fromBufferAttribute(attr,i<0?attr.count+i:i);
   };
   const join=key=>Math.max(...Array.from({length:11},(_,i)=>
    ring(arch,key,i-11).distanceTo(ring(down,key,i))));
   const roots=groups.heart.children.filter(o=>o.geometry.parameters?.radius===1.9);
   const original=arch||down;
   const sections=original.geometry.attributes.position.count/11;
   const centers=Array.from({length:sections},(_,i)=>
    ring(original,'position',i*11).lerp(ring(original,'position',i*11+5),.5));
   const connections={
    seam:arch?join('position'):null,normals:arch?join('normal'):null,
    endpoint:centers.at(-1)?.distanceTo(new T.Vector3(26,-181,-4)),
    staticArch:arch?.parent===groups.heart&&!arch.userData.chamber&&down.parent===groups.vessels,
    roots:roots.map(o=>Math.min(...centers.map(c=>c.distanceTo(o.geometry.parameters.path.getPoint(0))))),
    views:[]
   };
   for(const id of ['heart','kidney','adrenal','vessels','bones','all']){
    for(const isolate of [false,true]){
     if(id==='all'&&isolate)continue;
     shot({id,isolate,layer:id==='all'?'heart':'all',yaw:['kidney','adrenal'].includes(id)?Math.PI:0});
     const renal=['left','right'].flatMap(side=>['artery','vein'].map(k=>opacity(mesh(side+'-renal-'+k))));
     connections.views.push({id,isolate,arch:opacity(arch||down),down:opacity(down),vein:opacity(vein),
      branches:Math.min(...roots.map(opacity)),renal:Math.min(...renal),renalMax:Math.max(...renal)});
    }
   }
   shot();
   const center=id=>new T.Box3().setFromObject(groups[id]).getCenter(new T.Vector3()).x;
   const kidneys=groups.kidney.children.filter(o=>o.geometry.type==='SphereGeometry');
   const report={connections,clearance,skin,end:-points.at(-1).y,roots:!!mesh('nerve-roots'),gap,radius:aorta.radius,
    arch:at(4).toArray(),cava:cava.getPoint(0).distanceTo(mesh('right-atrium').position),
    artery:tube('right-renal-artery').path.getPoint(0).distanceTo(at(8)),
    vein:tube('left-renal-vein').path.getPoint(0).distanceTo(cava.points[3]),
    heart:center('heart'),stomach:center('stomach'),liver:center('liver'),
    lower:kidneys.find(o=>o.position.x<0).position.y<kidneys.find(o=>o.position.x>0).position.y};
   report.beats=[0,.09,.36,.94].map(seconds=>{
    shot({id:'heart',seconds});
    return ['atrium','ventricle'].map(c=>groups.heart.children.find(o=>o.userData.chamber===c).scale.x);
   });
   shot({inside:true,blood:true});
   const tunnel=api.getTunnel(),carriers=tunnel.scene.children.filter(o=>o.userData.carrier);
   let maxArea=0;
   // Bound each projected particle by a rectangle, including at maximum zoom.
   for(const blood of [true,false])for(const [stage,[,a,b]] of api.sections[+blood].entries()){
    for(const [zoom,aspect] of [[1,.55],[5,1.7],[1,1]])for(let i=0;i<=10;i++){
     tunnel.cam.zoom=zoom;
     tunnel.draw(blood,stage,a+(b-a)*i/10,aspect,0,i/10);
     for(const o of carriers.filter(o=>o.visible)){
      const pos=o.position.clone().applyMatrix4(tunnel.cam.matrixWorldInverse);
      const z=-pos.z,r=o.scale.x,m=tunnel.cam.projectionMatrix.elements;
      if(z<=r)throw Error('camera inside particle');
      maxArea=Math.max(maxArea,m[0]*m[5]*(r/(z-r))**2*(1+Math.abs(pos.x)/z)*(1+Math.abs(pos.y)/z));
     }
    }
   }
   return {...report,maxArea};
  });
  console.log(measurements);
  const m=measurements;
  assert(m.clearance>0&&m.skin>0&&m.end>=285&&m.end<=295&&m.roots);
  assert.deepEqual(m.arch,[26,-181,-4]);assert(m.gap<=m.radius);
  assert(m.cava<12&&m.artery<.001&&m.vein<.001);
  assert(m.heart>0&&m.stomach>0&&m.liver<0&&m.lower);
  const [rest,early,late,next]=m.beats;
  assert(early[0]<rest[0]&&early[1]===rest[1]&&late[0]===rest[0]&&late[1]<rest[1]);
  assert(Math.abs(next[0]-early[0])<1e-6);
  assert(m.maxArea>0&&m.maxArea<=.15);
  const c=m.connections,failed=[];
  console.table(c.views);
  if(!c.staticArch||c.seam!==0||c.normals!==0||!(c.endpoint<.0001))failed.push('arch seam or grouping');
  if(c.roots.length!==3||c.roots.some(d=>d>m.radius))failed.push('branch roots');
  for(const v of c.views){
   const label=v.id+(v.isolate?' isolated':' normal');
   if(v.id==='heart'){
    if(v.arch!==1||v.branches!==1)failed.push(label);
   }else if(v.id==='kidney'||v.id==='adrenal'){
    const hidden=v.id==='adrenal'&&v.isolate;
    if(Math.min(v.down,v.vein)<.55||(hidden?v.renalMax!==0:v.renal<=0))failed.push(label);
   }else if(v.arch!==v.down||(!v.isolate&&v.arch<=0))failed.push(label);
  }
  assert.deepEqual(failed,[],'VESSEL_CONNECTIONS '+failed.join(', '));
  await close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
