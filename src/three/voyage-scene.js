import * as T from './vendor/three.module.min.js';
const V=T.Vector3;
const vec=([x,y,z])=>new V(x,170-y,z);
// Parallel-transport frames keep bends smooth even where curvature changes sign.
function tube(path,sides,color){
 const curve=path.map(vec),pos=[],idx=[],rgb=[];
 let normal=new V(1,0,0);
 for(let i=0;i<curve.length;i++){
   const span=Math.max(3,Math.round(path[i][3]*1.6));
   const axis=curve[Math.min(curve.length-1,i+span)].clone().sub(curve[Math.max(0,i-span)]).normalize();
   if(Math.abs(axis.dot(normal))>.999)normal.set(0,0,1);
   const bin=new V().crossVectors(axis,normal).normalize();
   normal=new V().crossVectors(bin,axis).normalize();
   const col=new T.Color(color(i));
   for(let j=0;j<sides;j++){
     const a=j*2*Math.PI/sides, r=path[i][3];
     const p=curve[i].clone().addScaledVector(normal,r*Math.cos(a)).addScaledVector(bin,r*Math.sin(a));
     pos.push(...p.toArray());rgb.push(...col.toArray());
     if(i){
       const x=i*sides+j,y=i*sides+(j+1)%sides;
       idx.push(x-sides,y-sides,x,x,y-sides,y);
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setIndex(idx);
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 g.computeVertexNormals();
 return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.38,side:T.DoubleSide}));
}
export function createModel(canvas,model,cell,fail){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.8,devicePixelRatio));
 const scene=new T.Scene(),root=new T.Group(),camera=new T.OrthographicCamera(-170,170,170,-170,1,1300);
 camera.position.z=650;
 scene.add(root,new T.HemisphereLight(0xfff1dc,0x6c5488,1.55));
 function sun(x,y,z,c,p){
   const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l);
 }
 sun(-3,5,4,0xfff3de,2.25);sun(2,1,-2,0x8cdfff,3);sun(4,-2,3,0xffafd9,.48);
 function oval(x,y,z,w,h,d,col,angle=0,opacity=1){
   const mesh=new T.Mesh(new T.SphereGeometry(1,36,28),new T.MeshStandardMaterial({color:col,roughness:.44,transparent:opacity<1,opacity,depthWrite:opacity===1}));
   mesh.scale.set(w,h,d);mesh.position.copy(vec([x,y,z]));mesh.rotation.z=angle;root.add(mesh);return mesh;
 }
 function branch(pts,r,col){
   const c=new T.CatmullRomCurve3(pts.map(vec));
   root.add(new T.Mesh(new T.TubeGeometry(c,24,r,9,false),new T.MeshStandardMaterial({color:col,roughness:.52})));
 }
 const {pts,stops}=model;
 const color=i=>cell?(i<stops[3]||i>stops[9]?0x509fe9:0xfa4c59):
    i<stops[1]+55?0xee9889:i<stops[2]+51?0xfe7b68:i<stops[4]-93?0xffb288:0xd36377;
 root.add(tube(cell?pts.map(([x,y,z,r])=>[x,y,z,Math.min(r,5)]):pts,22,color));
 for(const i of [0,pts.length-1]){
   const [x,y,z,r]=pts[i];oval(x,y,z,r,r,r,color(i));
 }
 if(!cell){
   oval(0,22,16,16,6,6,0xd95462);oval(0,21,21,12,2.9,2,0x63263c);
   oval(0,23,22,9,1.6,1.2,0xff9093);
   // Anatomical context lies behind the dissected tract.
   oval(-32,151,-26,44,22,19,0x9f4346,.19);
   oval(-50,158,-23,24,21,17,0xa24449,.33);
   oval(-33,174,-12,5,9,5,0x72a77a,-.44);
   branch([[-51,265,1],[-56,280,1],[-50,289,2]],2.6,0xce6473);
   oval(-50,267,4,11,12,10,0xd36377);
   oval(31,153,5,21,23,20,0xfe7b68,-.2);
 }else{
   oval(118,199,-10,17,43,11,0xae4757,.19);
   for(let j=-2;j<=2;j++)branch([[113+j*3,167,0],[119+j*4,201,0],[124+j*2,231,0]],.8,0xde7475);
   oval(5,158,-9,30,28,19,0x982744,.3);
   oval(-11,147,7,13,14,10,0x509fe9);
   oval(-6,166,7,13,16,10,0x4483ca,.45);
   oval(16,146,4,12,13,9,0xe5586b);
   oval(20,169,7,14,21,12,0xd6324d,.38);
   oval(17,173,-6,18,24,18,0xb63748,.5);
   branch([[11,147,-6],[37,157,0],[58,145,1]],3.6,0xe54458);
   branch([[55,128,1],[65,135,1],[58,145,1]],2.4,0xd1788a);
   branch([[-5,129,10],[30,127,7],[55,128,1]],3.4,0x559cdc);
 }
 for(let side of [-1,1]){
   const x=cell?49:36, y=cell?130:93;
   const lung=oval(side*x,y,-32,cell?31:26,cell?51:38,17,cell?0xda8290:0x4f91aa,side*.24,cell?1:.54);
   const attr=lung.geometry.attributes.position;
   for(let i=0;i<attr.count;i++)attr.setX(i,attr.getX(i)*(1-.24*attr.getY(i)));
   lung.geometry.computeVertexNormals();
   for(let j=-1;j<=1;j++){
     const X=side*x;
     branch([[X*.45,y-14,-16],[X,y,-14],[X+j*13,y+22,-16]],cell?1.8:1.2,cell?0xf2b5ac:0x76aabc);
   }
 }
 let width=0,height=0;
 canvas.addEventListener('webglcontextlost',fail);
 return {
   draw(w,h,yaw,pitch,zoom,focus){
     if(w!==width||h!==height){renderer.setSize(w,h,false);width=w;height=h;}
     root.rotation.set(pitch,yaw,0,'YXZ');
     const scale=Math.min(h/340,w/(cell?300:245))*zoom;
     const target=vec(focus).applyQuaternion(root.quaternion);
     camera.position.x=target.x;camera.position.y=target.y;
     camera.left=-w/(2*scale);camera.right=-camera.left;
     camera.top=h/(2*scale);camera.bottom=-camera.top;
     camera.updateProjectionMatrix();renderer.render(scene,camera);
     return p=>{
       const v=vec(p).applyQuaternion(root.quaternion).project(camera);
       return [(v.x+1)*w/2,(1-v.y)*h/2];
     };
   },
   dispose(){
     canvas.removeEventListener('webglcontextlost',fail);
     root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
     renderer.dispose();
   }
 };
}
