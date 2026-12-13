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

const heartPromise=import('data:text/javascript;base64,'+read('src/three/heart-model.js').toString('base64'));
const bloodJourney=require(path.join(root,'src/content.js')).journeys.find(j=>j.id==='blood');
test('heart route derives from existing blood journey, preserves directed cycle and valve adjacency',async()=>{
 const h=await heartPromise,route=h.makeCircuit(bloodJourney);
 assert.deepEqual(route.map(n=>n.id),h.REQUIRED_IDS);assert.equal(route.length,12);
 for(let i=0;i<12;i++)assert.ok(bloodJourney.edges.some(e=>e.from===route[i].id&&e.to===route[(i+1)%12].id));
 assert.equal(h.VALVES.length,4);for(const v of h.VALVES)assert.ok(bloodJourney.edges.some(e=>e.from===v.from&&e.to===v.to));
 for(const n of route){assert.equal(h.POSITIONS[n.id].length,3);assert.ok(h.POSITIONS[n.id].every(Number.isFinite));}
 const invalid={...bloodJourney,edges:bloodJourney.edges.map(e=>e.from==='rv'?{...e,to:'aorta'}:e)};
 assert.throws(()=>h.makeCircuit(invalid));
 assert.equal(route.find(n=>n.id==='pa').oxygen,'low');assert.equal(route.find(n=>n.id==='pv').oxygen,'high');
});
test('heart prediction and full loop; toggles preserve progress; no invalid advance',async()=>{
 const h=await heartPromise,r=h.makeCircuit(bloodJourney);let s=h.initialHeartState();
 assert.equal(h.transitionHeart(r,s,{type:'next'}),s);assert.equal(h.transitionHeart(r,s,{type:'explain'}),s);
 s=h.transitionHeart(r,s,{type:'predict',value:'aorta'});
 for(let i=0;i<12;i++){assert.equal(h.currentNode(r,s).id,r[i].id);s=h.transitionHeart(r,s,{type:'next'});}
 assert.equal(s.steps,12);assert.equal(h.currentNode(r,s).id,'vena');assert.ok(h.canExplain(r,s));
 s=h.transitionHeart(r,s,{type:'cut',value:false});s=h.transitionHeart(r,s,{type:'part',value:'mitral'});
 assert.equal(s.steps,12);assert.equal(s.cut,false);assert.equal(s.part,'mitral');
 s=h.transitionHeart(r,s,{type:'explain'});assert.equal(s.revealed,true);
 s=h.transitionHeart(r,s,{type:'previous'});assert.equal(s.steps,11);assert.equal(s.revealed,false);
 assert.equal(h.transitionHeart(r,s,{type:'part',value:'__proto__'}),s);
 assert.deepEqual(h.transitionHeart(r,s,{type:'reset'}),h.initialHeartState());
});
test('heart modules are local, independent of saved records and lazily loaded',()=>{
 for(const p of ['src/three/heart-model.js','src/three/heart-scene.js','src/three/heart-ui.js']){
  assert.ok(manifest.files.some(f=>f.path===p));assert.doesNotMatch(txt(p),/localStorage|sessionStorage|fetch\s*\(|https?:\/\//);
 }
 assert.match(txt('src/three/heart-ui.js'),/import\("\.\/engine\.js"\)/);assert.match(txt('src/app.js'),/import\("\.\/three\/heart-ui\.js"\)/);
});

const bodyPromise=import('data:text/javascript;base64,'+read('src/three/body-model.js').toString('base64'));
test('body layer catalogue uses existing atlas IDs, art and consistent front/back/side coordinates',async()=>{
 const b=await bodyPromise;assert.equal(b.LAYERS.length,4);assert.equal(b.PARTS.length,14);assert.equal(new Set(b.PARTS.map(p=>p.id)).size,14);
 assert.ok(b.validateCatalogue(require(path.join(root,'src/content.js')).organs));
 for(const p of b.PARTS){assert.ok(b.LAYERS.some(l=>l.id===p.layer));assert.ok(manifest.files.some(f=>f.path===p.art));assert.ok(p.shapes.length>0);
 for(const sh of p.shapes){const coords=sh.kind==='ellipsoid'?[...sh.c,...sh.s]:[...sh.a,...sh.b,sh.r];assert.ok(coords.every(Number.isFinite));assert.ok(sh.kind==='ellipsoid'?sh.s.every(x=>x>0):sh.r>0);}}
 const heart=b.getPart('circ-heart').shapes[0].c,spine=b.getPart('bone-spine').shapes[0].a;
 assert.ok(heart[2]>spine[2]);assert.ok(b.getPart('ex-kidney').shapes.every(s=>s.c[2]<b.getPart('digest-small-intestine').shapes[0].c[2]));
 assert.ok(b.getPart('digest-liver').shapes[0].c[0]<0);
 assert.deepEqual(b.project([-.2,.3,.1],'front'),[-.2,.3]);assert.deepEqual(b.project([-.2,.3,.1],'back'),[.2,.3]);assert.deepEqual(b.project([-.2,.3,.1],'side'),[-.1,.3]);
 assert.throws(()=>b.validateCatalogue([]));
});
test('body tasks require prediction, both parts and reference view; layer toggles preserve learning',async()=>{
 const b=await bodyPromise;
 for(const task of b.TASKS){let s=b.initialBodyState();s=b.transitionBody(s,{type:'task',value:task.id});assert.equal(b.canExplain(s),false);
 s=b.transitionBody(s,{type:'predict',value:task.correct});s=b.transitionBody(s,{type:'select',value:task.required[0]});assert.equal(b.canExplain(s),false);
 s=b.transitionBody(s,{type:'select',value:task.required[1]});assert.equal(b.canExplain(s),false);s=b.transitionBody(s,{type:'view',value:task.view});assert.ok(b.canExplain(s));
 s=b.transitionBody(s,{type:'explain'});assert.ok(s.revealed);s=b.transitionBody(s,{type:'preset',value:'all'});assert.equal(b.visibleParts(s).length,14);assert.ok(s.revealed);
 const layer=b.getPart(s.selected).layer;s=b.transitionBody(s,{type:'layer',value:layer});assert.equal(s.selected,null);assert.ok(!s.layers.includes(layer));assert.ok(s.revealed);
 assert.equal(b.transitionBody(s,{type:'select',value:'__proto__'}),s);assert.deepEqual(b.transitionBody(s,{type:'reset'}),b.initialBodyState());}
});
test('body scene/UI load locally without learner storage; reuse the viewport',()=>{
 for(const p of ['src/three/body-model.js','src/three/body-scene.js','src/three/body-ui.js']){assert.ok(manifest.files.some(f=>f.path===p));assert.doesNotMatch(txt(p),/localStorage|sessionStorage|fetch\s*\(|https?:\/\//);}
 assert.match(txt('src/three/body-ui.js'),/import\("\.\/engine\.js"\)/);assert.match(txt('src/app.js'),/import\("\.\/three\/body-ui\.js"\)/);
});

const surfacePromise=import('data:text/javascript;base64,'+read('src/three/surface-model.js').toString('base64'));
test('sphere analogy preserves combined volume and exactly scales area with cube root of count',async()=>{
 const s=await surfacePromise,base=s.measure('alveoli',1);
 for(const n of [1,8,27]){
  const m=s.measure('alveoli',n),p=s.placements('alveoli',n);
  assert.ok(Math.abs(m.volume-base.volume)<1e-10);assert.ok(Math.abs(m.ratio-Math.cbrt(n))<1e-10);
  assert.equal(p.length,n);
  for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)assert.ok(Math.hypot(...p[i].center.map((v,k)=>v-p[j].center[k]))>2*m.radius);
 }
 assert.throws(()=>s.measure('alveoli',0));assert.throws(()=>s.measure('unknown',1));
});
test('posts add side area only, preserve base area and remain separated inside base',async()=>{
 const s=await surfacePromise,base=s.BASE_SIDE**2;
 for(const n of [0,4,9,16]){
  const m=s.measure('villi',n),p=s.placements('villi',n);
  assert.equal(m.baseArea,base);assert.equal(m.covered,m.topArea);assert.ok(Math.abs(m.area-(base+n*2*Math.PI*s.RADIUS*s.HEIGHT))<1e-10);
  assert.equal(p.length,n);
  for(let i=0;i<p.length;i++){assert.ok(Math.abs(p[i].center[0])+s.RADIUS<=s.BASE_SIDE/2);assert.ok(Math.abs(p[i].center[2])+s.RADIUS<=s.BASE_SIDE/2);
   for(let j=i+1;j<p.length;j++)assert.ok(Math.hypot(p[i].center[0]-p[j].center[0],p[i].center[2]-p[j].center[2])>2*s.RADIUS);}
 }
});
test('surface inquiry requires prediction and both endpoint observations; invalid actions and reset are safe',async()=>{
 const m=await surfacePromise;
 for(const ex of Object.values(m.EXPERIMENTS)){let s=m.initialSurfaceState(ex.id);
 s=m.transitionSurface(s,{type:'condition',value:ex.goal});assert.equal(m.canExplain(s),false);
 s=m.transitionSurface(s,{type:'predict',value:ex.correct});s=m.transitionSurface(s,{type:'condition',value:ex.goal});assert.equal(m.canExplain(s),false);
 assert.equal(m.transitionSurface(s,{type:'condition',value:-1}),s);
 s=m.transitionSurface(s,{type:'condition',value:ex.base});assert.equal(m.canExplain(s),true);s=m.transitionSurface(s,{type:'explain'});assert.ok(s.revealed);
 assert.deepEqual(m.transitionSurface(s,{type:'reset'}),m.initialSurfaceState(ex.id));assert.ok(manifest.files.some(f=>f.path===ex.art));}
});
test('surface modules are local and independent of saved records; renderer is lazy',()=>{
 for(const p of ['src/three/surface-model.js','src/three/surface-scene.js','src/three/surface-ui.js']){assert.ok(manifest.files.some(f=>f.path===p));assert.doesNotMatch(txt(p),/localStorage|sessionStorage|fetch\s*\(|https?:\/\//);}
 assert.match(txt('src/three/surface-ui.js'),/import\("\.\/engine\.js"\)/);assert.match(txt('src/app.js'),/import\("\.\/three\/surface-ui\.js"\)/);
});

const internal=import('data:text/javascript;base64,'+read('src/three/internal-model.js').toString('base64'));
test('kidney nephron model separates filtration, reabsorption, secretion and urine route',async()=>{const m=await internal;assert.equal(m.kidneyParts.length,6);assert.equal(m.kidneyRoute.length,6);let s=m.initial('kidney');s=m.transition(s,{type:'stage',value:'nephron'});s=m.transition(s,{type:'select',value:'glomerulus'});assert.equal(m.chosen(s).id,'glomerulus');s=m.transition(s,{type:'explain'});assert.ok(s.revealed);s=m.transition(s,{type:'stage',value:'flow'});for(let i=0;i<6;i++)s=m.transition(s,{type:'step',value:i});assert.equal(s.step,5);assert.equal(m.transition(s,{type:'step',value:6}),s);});
test('representative animal cell exposes nine parts and reversible exploded mode',async()=>{const m=await internal;assert.equal(m.cellParts.length,9);for(const id of ['membrane','cytoplasm','nucleus','mitochondria','rough-er','smooth-er','golgi','ribosome','lysosome'])assert.ok(m.cellParts.some(p=>p.id===id));let s=m.initial('cell');s=m.transition(s,{type:'select',value:'nucleus'});assert.equal(m.chosen(s).name,'核');s=m.transition(s,{type:'explode',value:true});assert.ok(s.exploded);s=m.transition(s,{type:'explain'});assert.ok(s.revealed);s=m.transition(s,{type:'select',value:'__proto__'});assert.equal(s.selected,'nucleus');s=m.transition(s,{type:'explode',value:false});assert.equal(s.exploded,false);assert.deepEqual(m.transition(s,{type:'reset'}),m.initial('cell'));});
test('kidney and cell modules are local and do not access learner persistence',()=>{for(const p of ['src/three/internal-model.js','src/three/internal-scene.js','src/three/internal-ui.js']){assert.ok(manifest.files.some(f=>f.path===p));assert.doesNotMatch(txt(p),/localStorage|sessionStorage|fetch\\s*\\(|https?:\\/\\//);}assert.match(txt('src/app.js'),/import\\("\\.\\/three\\/internal-ui\\.js"\\)/);});
