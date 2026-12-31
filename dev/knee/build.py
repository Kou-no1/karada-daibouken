"""Offline build: original BP3D OBJ -> knee.bin. See README for dependencies."""
import csv, hashlib, zlib, json, sys, zipfile
from pathlib import Path
import numpy as np
import igl
import fast_simplification as fs
from scipy.sparse import diags
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter1d
HERE=Path(__file__).resolve().parent
FRONT=(1433,1442,1443,1441)
BACK=(1395,1444,1436,1435)
ANGLES=np.arange(0,131,5)
SCALE=.02
def mix(a,b,t):
    return a+(b-a)*np.asarray(t)[...,None]
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0.,1.)
    return t*t*(3-2*t)
def adjacency(f):
    a=igl.adjacency_matrix(f).astype(float)
    return diags(1/np.asarray(a.sum(1)).ravel())@a
def prepare(data,i):
    # Orient the original right leg with +Y up, +Z anterior. Use mm.
    v=np.fromstring(' '.join(l[2:] for l in data.splitlines() if l.startswith('v ')),sep=' ').reshape(-1,3)
    f=np.array([[int(a.split('/')[0])-1 for a in l.split()[1:]] for l in data.splitlines() if l.startswith('f ')])
    v,inv=np.unique(v,axis=0,return_inverse=True)
    v=(v[:,[0,2,1]]+[78,-390,80])*[1,1,-1]
    f=inv.ravel()[f]
    if i in FRONT+BACK:
        # Discard tiny detached islands before refining the source surface.
        _,comp=igl.facet_components(f)
        f=f[comp==np.bincount(comp).argmax()]
        idx,inv=np.unique(f,return_inverse=True)
        v,f=v[idx],inv.reshape(-1,3)
    if i in FRONT+BACK+(3381,3365,3387,3366,3152,3288):
        target=len(f)
        v,f=igl.loop(v,f)
        if i in FRONT+BACK:
            target=round(target*.76)
        elif i==3381: target=len(f)
        else: target=round(target*1.5)
        if target<len(f):v,f=fs.simplify(v,f,target_count=target)
    elif i==3393 or len(f)>390:
        v,f=fs.simplify(v,f,target_count=round(len(f)*(.32 if i==3393 else .64)))
    v=np.round(v/SCALE)*SCALE
    return v,f.astype(np.int64)
def load(path):
    assert hashlib.sha256(path.read_bytes()).hexdigest()=='ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793'
    mesh={}
    with zipfile.ZipFile(path) as z:
        for fma,bp,name,files in csv.reader((HERE/'parts.tsv').open(),delimiter='\t'):
            for fid in files.split(','):
                i=int(fid[2:])
                src=z.read(path.stem+'/'+fid+'.obj').decode()
                mesh[i]=prepare(src,i)
    return mesh

def rot(angle):
    return Rotation.from_euler('x',angle,degrees=True).as_matrix().T
def apply(v,pose):
    a,t=pose
    return v@rot(a)+t
def unapply(v,pose):
    a,t=pose
    return (v-t)@rot(-a)
class Surface:
    def __init__(self,v,f):
        self.v,self.f=v,f
        self.low=v.min(0)-1
        self.high=v.max(0)+1
        self.tree=igl.AABB()
        self.tree.init(v,f)
        self.normals=igl.per_vertex_normals(v,f)[f].mean(1)
    def distance(self,p):
        dd,k,q=[np.concatenate(x) for x in zip(*(self.tree.squared_distance(self.v,self.f,p[j:j+48]) for j in range(0,len(p),48)))]
        sign=np.where(((p-q)*self.normals[k]).sum(axis=1)<0,-1,1)
        d=sign*np.sqrt(dd)
        return d,q
def joints(mesh):
    # Follow the rolling condyles. Solve clearance in the moving plateau normal.
    fem=Surface(*mesh[3365])
    tib=Surface(*mesh[3387])
    def samples(i):
        v,f=mesh[i]
        p=np.vstack([v,v[f].mean(1)])
        return p[np.abs(p[:,1])<65]
    tf=samples(3387)
    pf=samples(3381)
    def adjust(a,shift,P,direction,obstacles,gap):
        off=shift@rot(a)
        d=direction@rot(a)
        for _ in range(9):
            p=P@rot(a)+off
            dist=min(ob.distance(unapply(p,pose))[0].min() for ob,pose in obstacles)
            if gap-dist<.015:break
            off+=d*(gap-dist)
        return off
    shins=[];caps=[]
    for a in ANGLES:
        # anterior glide in tibial coordinates increases at deep flexion
        sh=adjust(a,[0.,0.,14*(a/130)**1.3],tf,[0.,-1.,0.],[(fem,(0,0))],.16)
        shins.append(sh)
        pa=a*.76
        cp=adjust(pa,[0.,0.,-10*smooth(5,100,a)],pf,[0.,0.,1.],[(fem,(0,0)),(tib,(a,sh))],.85)
        caps.append(cp)
    def fair(arr):
        # avoid jerks where contact switches between condyles
        return gaussian_filter1d(np.array(arr),.95,axis=0,mode='nearest')
    # Preserve the rolling path but correct the clearance lost in smoothing.
    aligned=[]
    for angle,off in zip(ANGLES,fair(shins)):
        normal=np.array([0.,1.,0.])@rot(angle)
        for _ in range(4):
            gap=fem.distance(tf@rot(angle)+off)[0].min()
            off+=normal*(gap-.16)
        aligned.append((angle,off))
    return aligned,list(zip(ANGLES*.76,fair(caps)))

def refine(v,f,i):
    # Split long edges consistently on both sides, preserving the original faces.
    for _ in range(7):
        edges,inv=np.unique(np.sort(f[:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2),axis=0,return_inverse=True)
        lengths=np.linalg.norm(v[edges[:,1]]-v[edges[:,0]],axis=1)
        heights=v[edges,1].mean(1)
        limit=np.where(heights<65,9.,15.)
        if i in (1441,1443,1444):
            limit[np.abs(heights+14)<42]=4.6
        cut=lengths>limit
        if not cut.any():break
        # Bisect a set of nonadjacent edges per pass, longest first.
        ef=inv.reshape(-1,3)
        keep=lengths[ef]>=lengths[ef].max(1)[:,None]
        cut[ef[~keep]]=False
        m=np.nonzero(cut[ef].any(axis=1))[0]
        corner=np.argmax(cut[ef[m]],axis=1)
        a,b,c=f[m[:,None],(corner[:,None]+np.arange(3))%3].T
        e,ix=np.unique(ef[m,corner],return_inverse=True)
        h=len(v)+ix
        v=np.vstack([v,v[edges[e]].mean(1)])
        f[m]=np.c_[a,h,c]
        f=np.vstack([f,np.c_[h,b,c]])
    return v,f

def muscle(i,mesh,surfaces):
    v,f=refine(*mesh[i],i)
    adj=adjacency(f)
    for _ in range(3):
        v+=.36*(adj@v-v)
        v-=.28*(adj@v-v)
    y=v[:,1]
    origin=3152 if i in (1433,1395,1435,1436) else 3365
    insertion=3366 if i in (1395,1444) else 3387
    # Project the source end patches onto their actual attachment bones.
    pins=[]
    for j,delta in [(origin,y.max()-y),(insertion,y-y.min())]:
        k=np.flatnonzero(delta<25)
        d,q=surfaces[j].distance(v[k])
        score=np.abs(d)+.36*delta[k]
        idx=np.argsort(score)[:6]
        pins.append((j,k[idx],q[idx]))
    front=i in FRONT
    # Use the same attachment mask throughout flexion, so colour travels with the tissue.
    top,base={1433:(368,98),1442:(334,48),1441:(310,47),1443:(286,29),
              1395:(315,60),1444:(221,40),1435:(293,19),1436:(320,86)}[i]
    tendon=np.maximum(smooth(top,top+75,y),smooth(base,base-55,y))
    # Keep origins along the shaft stable, not only the end points.
    fixed=np.zeros(len(v))
    if origin==3365:
        d,_=surfaces[3365].distance(v)
        fixed=smooth(12,1,d)*smooth(25,130,y)
        for _ in range(3):fixed=adj@fixed
    return v,f,adj,pins,tendon,fixed

def warp(i,v,shin,cap,fixed):
    x,y,z=v.T
    a=shin[0]/130
    out=v.copy()
    if i in FRONT:
        # Fade from the moving tuberosity to the gliding patella, then wrap
        # onto the anterior femoral surface. No cut through the original muscle.
        w=smooth(64,0,y)
        angle=np.radians(cap[0]*w)
        cy=np.cos(angle);sy=np.sin(angle)
        out[:,1]=y*cy-z*sy
        out[:,2]=y*sy+z*cy
        out[:,2]-=a*16*smooth(0,34,y)*smooth(87,34,y)*smooth(0,28,z)
        out+=w[:,None]*cap[1]
        out=mix(out,apply(v,shin),smooth(-21,-53,y))
        strength=1-a
        belly=np.exp(-((y-202)/118)**2)*smooth(5,90,y)*smooth(430,348,y)
        free=smooth(3,60,y)*smooth(405,310,y)
        # Shorten around the muscle belly and increase the outward thickness.
        out[:,1]+=strength*(196-y)*.30*free
        out[:,2]+=belly*((strength*33-6)*smooth(3,56,z)+strength*6)
        out[:,0]+=(x+19)*.10*strength*belly
    else:
        # Behind the knee the tendon wraps laterally or medially around the condyles.
        outer=i in (1395,1444)
        pivot=np.array([0.,-37.,-17. if outer else -6.])
        lift=apply(pivot,shin)-pivot
        free=smooth(360,12,y)
        out+=free[:,None]*lift
        out[:,2]-=a*11*smooth(-30,20,y)*smooth(140,25,y)
        if i==1444:
            # The short head keeps its deep surface close to the shaft.
            out[:,2]+=a*22*smooth(-26,15,y)*smooth(160,60,y)*smooth(-29,1,z)
        out=mix(out,apply(v,shin),smooth(25,-39,y))
        # At deep flexion make room for the moving shin on either side.
        side=-1 if outer else 1
        out[:,0]+=side*5*a*smooth(-39,-2,y)*smooth(90,5,y)
        belly=np.exp(-((y-188)/113)**2)*smooth(-14,86,y)*smooth(361,285,y)
        out[:,1]+=a*.16*(176-y)*smooth(-15,75,y)*smooth(357,275,y)
        out[:,2]-=belly*a*(7+26*smooth(-3,-51,z))
        out[:,0]+=a*belly*.09*x
    return mix(out,v,fixed)

def project(out,adj,surfaces,shin,cap,anchors,target):
    """Relax contact over adjacent vertices instead of snapping the outline."""
    for j in (3152,3365,3387,3366,3381):
        b=surfaces[j]
        pose=shin if j in (3387,3366) else cap if j==3381 else (0.,np.zeros(3))
        p=unapply(out,pose)
        idx=np.flatnonzero(((p>b.low)&(p<b.high)).all(1))
        if not len(idx):continue
        d,q=b.distance(p[idx])
        pick=d<.42
        if not pick.any():continue
        k=idx[pick]
        correction=np.zeros_like(out)
        normal=(p[k]-q[pick])/np.where(abs(d[pick])>1e-7,d[pick],1)[:,None]
        correction[k]=((.42-d[pick,None])*normal)@rot(pose[0])
        # A few rounds of constrained diffusion keep the contact patch smooth.
        required=correction[k].copy()
        for _ in range(8):
            correction=.5*(adj@correction+correction)
            correction[k]+=.85*(required-correction[k])
            correction[anchors]=0
        out+=correction
    out[anchors]=target
    return out

def fair_contacts(out,adj,f,surfaces,shin,cap,anchors,target):
    # Constraints at triangle centres matter where the surface of the bone is convex.
    for j in (3365,3387,3366,3381):
        b=surfaces[j]
        pose=shin if j in (3387,3366) else cap if j==3381 else (0.,np.zeros(3))
        local=unapply(out,pose)
        centre=local[f].mean(1)
        near=((centre>b.low)&(centre<b.high)).all(1)&(np.abs(centre[:,1])<75)
        tri=f[near]
        if not len(tri):continue
        p=centre[near]
        for _ in range(4):
            d,q=b.distance(p)
            inside=d<-.04
            if not inside.any():break
            move=q[inside]-p[inside]
            take=tri[inside]
            delta=np.zeros_like(out)
            np.add.at(delta,take.ravel(),np.repeat(move,3,axis=0))
            delta/=np.maximum(1,np.bincount(take.ravel(),minlength=len(out)))[:,None]
            delta+=.45*(adj@delta)
            delta[anchors]=0
            local+=delta
            tri=take
            p=local[take].mean(1)
        out=apply(local,pose)
    out[anchors]=target
    return out

def pose_mesh(i,part,surfaces,shin,cap):
    v,f,adj,pins,_,fixed=part
    out=warp(i,v,shin,cap,fixed)
    if i==1444:
        # Guide the short head around the outside of the fibular head.
        local=unapply(out,shin)
        local[:,0]-=9*smooth(-64,-44,v[:,1])*smooth(-3,-30,v[:,1])
        out=apply(local,shin)
    targets=[pins[0][2],apply(pins[1][2],shin)]
    anchors=np.concatenate([p[1] for p in pins])
    target=np.vstack(targets)
    # Fair the deformed geometry, preserving the perimeter of the attachment patches.
    corr=np.zeros_like(out)
    for _ in range(12):
        corr[anchors]=target-out[anchors]
        corr=adj@corr
    out+=corr
    for _ in range(3):
        out+=.34*(adj@out-out)
        out[anchors]=target
    out=project(out,adj,surfaces,shin,cap,anchors,target)
    for _ in range(4):
        out+=.28*(adj@out-out)
        out[anchors]=target
    out=project(out,adj,surfaces,shin,cap,anchors,target)
    return fair_contacts(out,adj,f,surfaces,shin,cap,anchors,target)

def encode(mesh,shins,caps,frames,parts):
    payload=bytearray()
    def emit(v,typ='<i2'):
        offset=len(payload)
        payload.extend(np.ascontiguousarray(v,dtype=typ).tobytes())
        return offset
    meta={'scale':SCALE,'step':5,'parts':[]}
    for name,poses in [('shin',shins),('cap',caps)]:
        meta[name]=[[float(a),*np.round(off,5).tolist()] for a,off in poses]
    for i,(v,f) in mesh.items():
        ismus=i in parts
        kind=('front' if i in FRONT else 'back') if ismus else 'fixed' if i in (3152,3288,3393,3365) else 'cap' if i==3381 else 'shin'
        p={'id':i,'kind':kind}
        if ismus:
            _,f,_,pins,tendon,_=parts[i]
            v=np.stack([frame[i] for frame in frames])
            p['pins']=[dict(bone=j,vertices=k.tolist()) for j,k,_ in pins]
            p['tendon']=emit(np.rint(tendon*255),'u1')
            if len(payload)%2:payload.append(0)
        q=np.rint(v/SCALE).astype(np.int32)
        if ismus:
            # The second difference is close to zero for almost linear displacements.
            q[1:]=np.diff(q,axis=0)
            q[2:]=np.diff(q[1:],axis=0)
        assert abs(q).max()<32767
        p.update(n=v.shape[-2],faces=len(f),indices=emit(f,'<u2'),position=emit(q))
        meta['parts'].append(p)
    header=json.dumps(meta,separators=(',',':')).encode()
    if len(header)%2:header+=b' '
    data=len(header).to_bytes(4,'little')+header+payload
    (HERE/'../../assets/bp3d-knee/knee.bin').write_bytes(zlib.compress(data,8))
    print('triangles',sum(p['faces'] for p in meta['parts']), 'bytes',(HERE/'../../assets/bp3d-knee/knee.bin').stat().st_size)

def generate(mesh,poses):
    shins,caps=poses
    surfaces={i:Surface(*mesh[i]) for i in (3152,3365,3387,3366,3381)}
    parts={i:muscle(i,mesh,surfaces) for i in FRONT+BACK}
    frames=[{i:pose_mesh(i,parts[i],surfaces,s,c) for i in parts} for s,c in zip(shins,caps)]
    encode(mesh,shins,caps,frames,parts)

if __name__=='__main__':
    bones=load(Path(sys.argv[1]))
    generate(bones,joints(bones))
