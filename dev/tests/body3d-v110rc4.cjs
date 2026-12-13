const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p)),txt=p=>read(p).toString('utf8');
const mod='src/three/model.js';
const modelPromise=import('data:text/javascript;base64,'+read(mod).toString('base64'));
const manifest=JSON.parse(txt('release-manifest.json'));
test('elbow canonical geometry is deterministic; hinge rotation preserves bone length and axial spacing',async()=>{
 const m=await modelPromise,base=m.poseGeometry(0);
 assert.deepEqual(m.POSES,[0,45,90,120]);
 for(const a of m.POSES){
  const p=m.poseGeometry(a);
  assert.deepEqual(p.joint,base.joint);assert.deepEqual(p.upper,base.upper);
  for(const k of ['radius','ulna'])assert.ok(Math.abs(m.length(...p[k])-m.length(...base[k]))<1e-10);
  assert.ok(Math.abs(m.length(p.radius[1],p.ulna[1])-.28)<1e-10);
  const angle=Math.atan2(p.radius[1][0],-p.radius[1][1])*180/Math.PI;
  assert.ok(Math.abs(angle-a)<1e-9);
  assert.ok([...p.flexor.flat(),...p.extensor.flat()].every(Number.isFinite));
 }
 for(let i=1;i<m.POSES.length;i++){
  const before=m.poseGeometry(m.POSES[i-1]),after=m.poseGeometry(m.POSES[i]);
  assert.ok(m.length(...after.flexor)<m.length(...before.flexor));
  assert.ok(m.length(...after.extensor)>m.length(...before.extensor));
  assert.deepEqual(m.observation(m.POSES[i]),{flexor:'短い',extensor:'長い'});
 }
 assert.throws(()=>m.poseGeometry(-1),RangeError);assert.throws(()=>m.poseGeometry(180),RangeError);
});
test('predict, observe extended and bent, explain; reset and invalid actions preserve safe state',async()=>{
 const m=await modelPromise;let s=m.initialState();
 s=m.transition(s,{type:'pose',value:120});assert.deepEqual(s.observed,[]);
 assert.equal(m.transition(s,{type:'explain'}).revealed,false);
 s=m.transition(s,{type:'predict',value:'extensor'});assert.equal(s.prediction,'extensor');
 assert.equal(m.canExplain(s),false);s=m.transition(s,{type:'pose',value:0});
 s=m.transition(s,{type:'pose',value:45});assert.equal(m.canExplain(s),false);
 s=m.transition(s,{type:'pose',value:90});assert.equal(m.canExplain(s),true);
 s=m.transition(s,{type:'explain'});assert.equal(s.revealed,true);
 s=m.transition(s,{type:'part',value:'bone'});assert.equal(s.part,'bone');assert.equal(s.revealed,true);
 assert.equal(m.transition(s,{type:'pose',value:'90'}),s);assert.equal(m.transition(s,{type:'part',value:'__proto__'}),s);
 s=m.transition(s,{type:'predict',value:'flexor'});assert.deepEqual(s.observed,[]);assert.equal(s.revealed,false);
 assert.deepEqual(m.transition(s,{type:'reset'}),m.initialState());
});
test('pinned Three r180 MIT files match upstream Git blobs and runtime inventory; no remote runtime imports',()=>{
 const lock=JSON.parse(txt('src/three/vendor/dependency-lock.json'));
 assert.equal(lock.version,'0.180.0');assert.equal(lock.commit,'0af9729d0c143a86a1d725d6e2c3ad83301f3f34');assert.equal(lock.license,'MIT');
 for(const f of lock.files){const raw=read(f.path);
  assert.equal(raw.length,f.bytes);assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),f.sha256);
  assert.equal(crypto.createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),f.gitBlob);
  assert.ok(manifest.files.some(x=>x.path===f.path&&x.sha256===f.sha256));
 }
 assert.match(txt('src/three/vendor/LICENSE.txt'),/MIT License[\s\S]*Copyright/);
 for(const p of ['src/three/model.js','src/three/engine.js','src/three/elbow-scene.js','src/three/lesson-ui.js']){
   assert.ok(manifest.files.some(x=>x.path===p));assert.doesNotMatch(txt(p),/localStorage|sessionStorage|fetch\s*\(|https?:\/\//);
 }
 assert.match(txt('src/three/lesson-ui.js'),/import\("\.\/engine\.js"\)/);
 assert.match(txt('src/app.js'),/import\("\.\/three\/lesson-ui\.js"\)/);
 assert.doesNotMatch(txt('index.html'),/src\/three\/|cdn\.|unpkg/);
 assert.match(txt('src/three/engine.js'),/webglcontextlost/);
 assert.match(txt('src/three/engine.js'),/renderer\.dispose\(\)/);
 assert.match(txt('src/three/elbow-scene.js'),/g\.dispose\(\)/);
});
