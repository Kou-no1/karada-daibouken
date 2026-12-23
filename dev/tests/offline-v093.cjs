const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'../..'),scope='https://test.invalid/karada/',source=fs.readFileSync(path.join(root,'sw.js'),'utf8');
// Deterministic Cache Storage / Response mock: byte copies, no Node stream tee behavior.
class MockResponse {
 constructor(body=null,opts={}){this.bytes=body==null?Buffer.alloc(0):Buffer.from(body);this.status=opts.status??200;this.headers=new Headers(opts.headers);this.ok=this.status>=200&&this.status<300;this.type='basic';}
 clone(){return new MockResponse(this.bytes,{status:this.status,headers:this.headers});}
 async arrayBuffer(){return this.bytes.buffer.slice(this.bytes.byteOffset,this.bytes.byteOffset+this.bytes.byteLength)}
 async text(){return this.bytes.toString()}
}
function harness(){const store=new Map(),handlers={},fail=new Set(),bad=new Set(),fetches=[];
 const caches={async open(n){if(!store.has(n))store.set(n,new Map());const m=store.get(n);return {async match(k){const v=m.get(k);return v?new MockResponse(v.body,{status:v.status,headers:v.headers}):undefined},async put(k,v){m.set(k,{body:Buffer.from(await v.arrayBuffer()),status:v.status,headers:[...v.headers]})},async delete(k){return m.delete(k)}}},async delete(n){return store.delete(n)},async keys(){return [...store.keys()]}};
 const ctx=vm.createContext({self:{registration:{scope},location:{origin:new URL(scope).origin},addEventListener:(n,f)=>handlers[n]=f},caches,URL,Request,Response:MockResponse,crypto:webcrypto,Uint8Array,Map,Error,Promise,Array,Number,Math,fetch:async req=>{const f='./'+req.url.slice(scope.length);fetches.push(f);if(fail.has(f))throw Error('offline');return new MockResponse(bad.has(f)?'bad release':fs.readFileSync(path.join(root,f)))}});
 vm.runInContext(source,ctx);const run=x=>vm.runInContext(x,ctx);const files=run('FILES'),name=run('CACHE'),prefix=run('PREFIX');
 async function event(n,extra={}){let task;handlers[n]({...extra,waitUntil:p=>task=p});return await task}
 async function message(type){let result;await event('message',{data:{type},ports:[{postMessage:x=>result=x}]});return result}
 return {store,fail,bad,fetches,files,name,prefix,event,message,run,cache:()=>caches.open(name),caches,handlers};}

test('install verifies full package; status verifies all actual bytes',async()=>{const h=harness();await h.event('install');assert.equal(h.store.get(h.name).size,h.files.length);const s=await h.message('KD_CACHE_STATUS');assert.equal(s.version,'v1.1.0-rc.16');assert.equal(s.present,h.files.length);assert.equal(s.invalid,0);assert.equal(s.missing,0)});
test('install hash mismatch deletes only new cache and preserves old release',async()=>{const h=harness();await h.caches.open(h.prefix+'v0.9.2');await h.caches.open('other-app');h.bad.add('./src/content.js');await assert.rejects(h.event('install'));assert.deepEqual(await h.caches.keys(),[h.prefix+'v0.9.2','other-app'])});
test('missing and corrupted cached file are independently detected; verified repair restores both',async()=>{const h=harness();await h.event('install');let c=await h.cache();await c.delete(scope+'style.css');await c.put(scope+'src/app.js',new MockResponse('corrupt'));let s=await h.message('KD_CACHE_STATUS');assert.equal(s.present,h.files.length-2);assert.equal(s.missing,1);assert.equal(s.invalid,1);h.fetches.length=0;s=await h.message('KD_CACHE_REPAIR');assert.equal(s.repaired,2);assert.equal(s.present,h.files.length);assert.equal(s.missing,0);assert.equal(s.invalid,0);assert.deepEqual(h.fetches.sort(),['./src/app.js','./style.css'])});
test('offline and wrong version repairs do not replace corrupt entry with unverified bytes',async()=>{const h=harness();await h.event('install');const c=await h.cache();await c.delete(scope+'style.css');await c.put(scope+'src/app.js',new MockResponse('corrupt'));h.fail.add('./style.css');h.bad.add('./src/app.js');const s=await h.message('KD_CACHE_REPAIR');assert.equal(s.present,h.files.length-2);assert.equal(s.invalid,1);assert.equal(s.missing,1);assert.equal(s.repaired,0);assert.equal(await (await c.match(scope+'src/app.js')).text(),'corrupt');assert.equal(await c.match(scope+'style.css'),undefined)});
test('activation only deletes older same-scope cache; retains unrelated apps',async()=>{const h=harness();await h.caches.open(h.prefix+'v0.9.2');await h.caches.open('other-app');await h.event('install');await h.event('activate');assert.deepEqual(await h.caches.keys(),['other-app',h.name])});
test('offline cached response and partial video Range work in worker simulation',async()=>{const h=harness();await h.event('install');for(const f of h.files)h.fail.add(f);const get=async(url,headers={})=>{let task;h.handlers.fetch({request:new Request(url,{headers}),respondWith:p=>task=p});return await task};const r=await get(scope+'src/content.js');assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(root,'src/content.js')));const video=await get(scope+'assets/video/heart.mp4',{Range:'bytes=0-99'});assert.equal(video.status,206);assert.equal((await video.arrayBuffer()).byteLength,100);assert.ok(video.headers.get('content-range').startsWith('bytes 0-99/'));const invalid=await get(scope+'assets/video/heart.mp4',{Range:'bytes=999999999-'});assert.equal(invalid.status,416)});

// RC6: a corrupt cached response is never returned on ordinary fetch or Range access.
async function getFrom(h,file,headers={},mode){let task;const request=new Request(scope+file,{headers});const req=mode?{url:request.url,method:request.method,headers:request.headers,mode}:request;h.handlers.fetch({request:req,respondWith:p=>task=p});return await task;}
test('RC6 corrupt script on online read is replaced only by hash-verified bytes',async()=>{const h=harness();await h.event('install');const c=await h.cache();await c.put(scope+'src/app.js',new MockResponse('bad script'));const r=await getFrom(h,'src/app.js');assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(root,'src/app.js')));assert.deepEqual(Buffer.from(await (await c.match(scope+'src/app.js')).arrayBuffer()),fs.readFileSync(path.join(root,'src/app.js')))});
test('RC6 damaged or absent offline script fails closed; unrelated cache remains valid',async()=>{const h=harness();await h.event('install');const c=await h.cache();await c.put(scope+'src/app.js',new MockResponse('bad script'));await c.delete(scope+'style.css');h.fail.add('./src/app.js');h.fail.add('./style.css');for(const file of ['src/app.js','style.css'])assert.equal((await getFrom(h,file)).status,503);assert.equal((await getFrom(h,'src/engine.js')).status,200);assert.equal(await (await c.match(scope+'src/app.js')).text(),'bad script')});
test('RC6 stale network version cannot replace a corrupt image',async()=>{const h=harness();await h.event('install');const c=await h.cache(),f='assets/art/zoom-heart.webp';await c.put(scope+f,new MockResponse('old image'));h.bad.add('./'+f);assert.equal((await getFrom(h,f)).status,503);assert.equal(await (await c.match(scope+f)).text(),'old image')});
test('RC6 corrupt video cannot serve even a partial Range offline',async()=>{const h=harness();await h.event('install');const c=await h.cache(),f='assets/video/heart.mp4';await c.put(scope+f,new MockResponse('bad video'));h.fail.add('./'+f);assert.equal((await getFrom(h,f,{Range:'bytes=0-5'})).status,503);h.fail.clear();const r=await getFrom(h,f,{Range:'bytes=0-99'});assert.equal(r.status,206);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(root,f)).subarray(0,100))});
test('RC6 damaged index navigation fails closed offline and recovers online',async()=>{const h=harness();await h.event('install');const c=await h.cache();await c.put(scope+'index.html',new MockResponse('bad HTML'));h.fail.add('./index.html');assert.equal((await getFrom(h,'',{},'navigate')).status,503);h.fail.clear();const r=await getFrom(h,'',{},'navigate');assert.equal(r.status,200);assert.equal(await r.text(),fs.readFileSync(path.join(root,'index.html'),'utf8'));});

// RC12: reject unsafe integer ranges before clamping; normal suffix ranges still work.
test('RC12 video Range supports suffix and clamped ranges without unsafe numbers',async()=>{const h=harness();await h.event('install');const file='assets/video/heart.mp4',bytes=fs.readFileSync(path.join(root,file));for(const [range,expected] of [['bytes=-64',bytes.subarray(-64)],['bytes=1-'+bytes.length,bytes.subarray(1)],['bytes=0-0',bytes.subarray(0,1)]]){const r=await getFrom(h,file,{Range:range});assert.equal(r.status,206);assert.deepEqual(Buffer.from(await r.arrayBuffer()),expected);}for(const range of ['bytes=-0','bytes=-9007199254740992','bytes=0-9007199254740992','bytes=999999999999999999999-','bytes=9-1','bytes=1-2,4-6'])assert.equal((await getFrom(h,file,{Range:range})).status,416,range);});

// RC21: query variants must still use the exact same verified package bytes.
test('RC21 query variants of known resources cannot bypass verified content',async()=>{const h=harness();await h.event('install');for(const f of h.files)h.fail.add(f);const r=await getFrom(h,'src/app.js?v=external');assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(root,'src/app.js')));const video=await getFrom(h,'assets/video/heart.mp4?v=2',{Range:'bytes=0-31'});assert.equal(video.status,206);assert.equal((await video.arrayBuffer()).byteLength,32);const c=await h.cache();await c.put(scope+'src/app.js',new MockResponse('bad'));assert.equal((await getFrom(h,'src/app.js?v=external')).status,503);});
test('RC21 failed navigation returns accessible standalone recovery HTML without scripts',async()=>{const h=harness();await h.event('install');const c=await h.cache();await c.delete(scope+'index.html');h.fail.add('./index.html');const r=await getFrom(h,'?offline=1',{},'navigate');assert.equal(r.status,503);assert.match(r.headers.get('content-type'),/^text\/html/);assert.equal(r.headers.get('cache-control'),'no-store');const body=await r.text();assert.match(body,/学習記録を初期化する必要はありません/);assert.match(body,/href="https:\/\/test\.invalid\/karada\/"/);assert.doesNotMatch(body,/<script|localStorage|src=/);assert.match(body,/<main>/);assert.equal(await c.match(scope+'index.html'),undefined);});
test('RC21 unlisted resource and out-of-scope paths are not intercepted',async()=>{const h=harness();for(const url of [scope+'not-in-package.js?v=1','https://test.invalid/other/src/app.js?v=1','https://other.invalid/karada/src/app.js?v=1']){let intercepted=false;h.handlers.fetch({request:new Request(url),respondWith:()=>intercepted=true});assert.equal(intercepted,false,url);}});

test('3D dependencies and lesson modules are verified offline; corrupt vendor fails closed',async()=>{
 const h=harness();await h.event('install');for(const f of h.files)h.fail.add(f);
 for(const f of ['src/three/model.js','src/three/lesson-ui.js','src/three/engine.js','src/three/elbow-scene.js','src/three/vendor/three.module.min.js','src/three/vendor/three.core.min.js','src/three/vendor/LICENSE.txt','src/three/vendor/dependency-lock.json']){
  assert.ok(h.files.includes('./'+f),f);const r=await getFrom(h,f);assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(root,f)));
 }
 const c=await h.cache(),f='src/three/vendor/three.core.min.js';await c.put(scope+f,new MockResponse('corrupt vendor'));
 assert.equal((await getFrom(h,f)).status,503);
 assert.equal((await getFrom(h,'src/three/model.js')).status,200);
});

test('heart lesson and scene are included in verified offline package',async()=>{
 const h=harness();await h.event('install');for(const f of h.files)h.fail.add(f);
 for(const p of ['src/three/heart-model.js','src/three/heart-scene.js','src/three/heart-ui.js']){
  assert.ok(h.files.includes('./'+p));const r=await getFrom(h,p);assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(root,p)));
 }
});

test('full body modules are in the verified offline package',async()=>{
 const h=harness();await h.event('install');for(const f of h.files)h.fail.add(f);
 for(const p of ['src/three/body-model.js','src/three/body-scene.js','src/three/body-ui.js']){assert.ok(h.files.includes('./'+p));const r=await getFrom(h,p);assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(root,p)));}
});

test('surface experiments are included in the verified offline package',async()=>{
 const h=harness();await h.event('install');for(const f of h.files)h.fail.add(f);
 for(const p of ['src/three/surface-model.js','src/three/surface-scene.js','src/three/surface-ui.js']){assert.ok(h.files.includes('./'+p));const r=await getFrom(h,p);assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(root,p)));}
});

test('RC9 sensory modules are installed and cached offline',async()=>{
 const h=harness();await h.event('install');for(const f of h.files)h.fail.add(f);
 for(const p of ['src/three/sensory-model.js','src/three/sensory-scene.js','src/three/sensory-ui.js']){assert.ok(h.files.includes('./'+p));const r=await getFrom(h,p);assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(root,p)));}
});
