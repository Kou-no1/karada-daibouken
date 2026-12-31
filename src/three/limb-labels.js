import {Matrix4} from './vendor/three.module.min.js';

// Orthographic, front-facing indexed meshes only. Sample at two CSS pixels
// without a GPU readback or another render pass. Bones and tendons occlude.
export function createLimbLabels({camera,muscles,bones}){
 const kinds=[...new Set(muscles.map(({p})=>p.kind))];
 const meshes=[...bones.map(m=>({m,id:0})),...muscles.map(({m,p,tendon})=>({
  m,id:1+kinds.indexOf(p.kind),tendon
 }))];
 const vp=new Matrix4(),mvp=new Matrix4();
 const xyz=new Float64Array(Math.max(...meshes.map(({m})=>m.geometry.attributes.position.array.length)));
 let depth,owner,margin;
 function raster({m,id,tendon},w,h,W,H){
  const a=mvp.multiplyMatrices(vp,m.matrixWorld).elements;
  const v=m.geometry.attributes.position.array,faces=m.geometry.index.array;
  for(let i=0;i<v.length;i+=3){
   const x=v[i],y=v[i+1],z=v[i+2];
   xyz[i]=(1+a[0]*x+a[4]*y+a[8]*z+a[12])*W/4;
   xyz[i+1]=(1-a[1]*x-a[5]*y-a[9]*z-a[13])*H/4;
   xyz[i+2]=a[2]*x+a[6]*y+a[10]*z+a[14];
  }
  for(let i=0;i<faces.length;i+=3){
   const j=faces[i]*3,k=faces[i+1]*3,l=faces[i+2]*3;
   const x=xyz[j],y=xyz[j+1],z=xyz[j+2];
   const bx=xyz[k]-x,by=xyz[k+1]-y,cx=xyz[l]-x,cy=xyz[l+1]-y;
   const area=by*cx-bx*cy;
   if(area<=0)continue;
   const left=Math.max(1,Math.ceil(Math.min(x,xyz[k],xyz[l])));
   const right=Math.min(w-2,Math.floor(Math.max(x,xyz[k],xyz[l])));
   const top=Math.max(1,Math.ceil(Math.min(y,xyz[k+1],xyz[l+1])));
   const bottom=Math.min(h-2,Math.floor(Math.max(y,xyz[k+1],xyz[l+1])));
   for(let r=top;r<=bottom;r++)for(let c=left;c<=right;c++){
    const b=((r-y)*cx-(c-x)*cy)/area,d=((c-x)*by-(r-y)*bx)/area;
    if(b<0||d<0||b+d>1)continue;
    const t=1-b-d,dist=t*z+b*xyz[k+2]+d*xyz[l+2],n=r*w+c;
    if(dist>=depth[n]||dist< -1||dist>1)continue;
    depth[n]=dist;
    owner[n]=id&&t*tendon[j/3]+b*tendon[k/3]+d*tendon[l/3]<65?id:0;
   }
  }
 }
 return (W,H)=>{
  const w=Math.ceil(W/2)+1,h=Math.ceil(H/2)+1,size=w*h;
  if(depth?.length!==size){
   depth=new Float64Array(size);owner=new Uint8Array(size);margin=new Uint16Array(size);
  }
  depth.fill(Infinity);owner.fill(0);margin.fill(0);
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  for(const mesh of meshes)if(mesh.m.visible)raster(mesh,w,h,W,H);
  // Two passes measure the largest square inside each visible muscle.
  const edge=(i,j)=>owner[i]===owner[j]?margin[j]:0;
  for(let i=w;i<size-w;i++)if(owner[i]){
   margin[i]=1+Math.min(edge(i,i-1),edge(i,i-w-1),edge(i,i-w),edge(i,i-w+1));
  }
  const best={},scores={};
  for(let i=size-w-1;i>=w;i--)if(owner[i]){
   const r=margin[i]=Math.min(margin[i],1+Math.min(edge(i,i+1),edge(i,i+w-1),edge(i,i+w),edge(i,i+w+1)));
   if(r<3)continue; // 3px dot with a 4px clear radius
   const kind=kinds[owner[i]-1],x=2*(i%w),y=2*Math.floor(i/w);
   const score=r-Math.abs(y-H*.34)/H-Math.abs(x-W*.5)/W;
   if(score>(scores[kind]??-Infinity)){scores[kind]=score;best[kind]=[x,y]}
  }
  return best;
 };
}
