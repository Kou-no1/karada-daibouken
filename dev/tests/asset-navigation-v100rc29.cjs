const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');

const root=path.resolve(__dirname,'../..');
const scope='https://test.invalid/karada/';
const source=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const imageFile='assets/art/renal-corpuscle-rc18.webp';
const mime=file=>({'.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.mp4':'video/mp4','.webmanifest':'application/manifest+json'}[path.extname(file)]||'application/octet-stream');
const bytes=file=>fs.readFileSync(path.join(root,file));

// Exercise the actual worker fetch listener with byte-backed Cache Storage/Response mocks.
// This checks routing/integrity behavior, not browser SW registration or native storage.
class MockResponse {
  constructor(body=null,options={}){this.bytes=body==null?Buffer.alloc(0):Buffer.from(body);this.status=options.status??200;this.headers=new Headers(options.headers);this.ok=this.status>=200&&this.status<300;this.type='basic';}
  clone(){return new MockResponse(this.bytes,{status:this.status,headers:this.headers});}
  async arrayBuffer(){return this.bytes.buffer.slice(this.bytes.byteOffset,this.bytes.byteOffset+this.bytes.byteLength);}
  async text(){return this.bytes.toString();}
}

function harness(){
  const listeners={},stores=new Map(),fetches=[];
  let online=false,badNetwork=false;
  const caches={
    async open(name){
      if(!stores.has(name))stores.set(name,new Map());
      const store=stores.get(name);
      return {async match(key){return store.get(key)?.clone();},async put(key,response){store.set(key,new MockResponse(await response.arrayBuffer(),{status:response.status,headers:response.headers}));},async delete(key){return store.delete(key);}};
    },
    async keys(){return [...stores.keys()];},
    async delete(name){return stores.delete(name);}
  };
  const context=vm.createContext({self:{registration:{scope},location:{origin:new URL(scope).origin},addEventListener:(type,fn)=>listeners[type]=fn},caches,URL,Request,Response:MockResponse,crypto:webcrypto,Uint8Array,Map,Error,Promise,Array,Number,Math,fetch:async request=>{
    fetches.push(request.url);
    if(!online)throw Error('offline');
    const file=new URL(request.url).pathname.slice(new URL(scope).pathname.length);
    return new MockResponse(badNetwork?'wrong release':bytes(file),{headers:{'Content-Type':mime(file)}});
  }});
  vm.runInContext(source,context);
  const name=vm.runInContext('CACHE',context);
  return {
    fetches,
    setNetwork({available=false,wrongRelease=false}={}){online=available;badNetwork=wrongRelease;},
    async seed(file,body=bytes(file)){await (await caches.open(name)).put(new URL(file,scope).href,new MockResponse(body,{headers:{'Content-Type':mime(file)}}));},
    async cached(file){return (await caches.open(name)).match(new URL(file,scope).href);},
    request(file,{mode='navigate',headers={},method='GET'}={}){
      let response,intercepted=false;
      // Node Request does not allow mode:navigate, so the event carries the browser fields.
      listeners.fetch({request:{url:new URL(file,scope).href,method,mode,headers:new Headers(headers)},respondWith(value){intercepted=true;response=value;}});
      return {intercepted,response};
    }
  };
}

async function read(h,file,options){
  const request=h.request(file,options);
  assert.equal(request.intercepted,true,file);
  return await request.response;
}

test('RC29 renal image opened in a tab serves verified image bytes, including query/hash variants offline',async()=>{
  const h=harness();await h.seed(imageFile);
  for(const suffix of ['','?v=preview','#detail','?v=preview#detail']){
    const response=await read(h,imageFile+suffix);
    assert.equal(response.status,200);
    assert.equal(response.headers.get('content-type'),'image/webp');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes(imageFile));
  }
  assert.deepEqual(h.fetches,[]);
});

test('RC29 known CSS, script and manifest navigations retain their own bytes and content types',async()=>{
  const h=harness();
  for(const file of ['style.css','src/engine.js','manifest.webmanifest']){
    await h.seed(file);
    const response=await read(h,file+'?open=1');
    assert.equal(response.status,200);
    assert.equal(response.headers.get('content-type'),mime(file));
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes(file));
  }
  assert.deepEqual(h.fetches,[]);
});

test('RC29 video navigation and ordinary video fetch preserve verified byte ranges with query variants',async()=>{
  const h=harness(),file='assets/video/heart.mp4';await h.seed(file);
  for(const mode of ['navigate','no-cors']){
    const response=await read(h,file+'?v=1',{mode,headers:{Range:'bytes=4-35'}});
    assert.equal(response.status,206);
    assert.equal(response.headers.get('content-type'),'video/mp4');
    assert.equal(response.headers.get('content-range'),`bytes 4-35/${bytes(file).length}`);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes(file).subarray(4,36));
  }
  assert.deepEqual(h.fetches,[]);
});

test('RC29 root, index and unlisted in-scope navigations keep the existing verified app-shell fallback',async()=>{
  const h=harness();await h.seed('index.html');
  for(const file of ['./','?from=home','index.html','index.html?v=1#home','unlisted/path?test=1']){
    const response=await read(h,file);
    assert.equal(response.status,200);
    assert.equal(response.headers.get('content-type'),mime('index.html'));
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes('index.html'));
  }
  assert.deepEqual(h.fetches,[]);
});

test('RC29 failed app navigations keep standalone recovery HTML and never overwrite damaged cache',async()=>{
  const h=harness();await h.seed('index.html','damaged index');
  for(const file of ['./','index.html?retry=1','unlisted/path']){
    const response=await read(h,file),body=await response.text();
    assert.equal(response.status,503);
    assert.match(response.headers.get('content-type'),/^text\/html/);
    assert.equal(response.headers.get('cache-control'),'no-store');
    assert.match(body,/学習記録を初期化する必要はありません/);
    assert.doesNotMatch(body,/<script|localStorage|src=/);
  }
  assert.equal(await (await h.cached('index.html')).text(),'damaged index');
});

test('RC29 damaged offline image navigation returns asset failure instead of app HTML or recovery page',async()=>{
  const h=harness();await h.seed(imageFile,'damaged image');await h.seed('index.html');
  const response=await read(h,imageFile+'?open=1');
  assert.equal(response.status,503);
  assert.match(response.headers.get('content-type'),/^text\/plain/);
  assert.doesNotMatch(await response.text(),/<!doctype|<html|<main/i);
  assert.equal(await (await h.cached(imageFile)).text(),'damaged image');
  assert.deepEqual(h.fetches,[new URL(imageFile,scope).href]);
});

test('RC29 damaged image navigation repairs only with matching release bytes',async()=>{
  const h=harness();await h.seed(imageFile,'damaged image');
  h.setNetwork({available:true,wrongRelease:true});
  assert.equal((await read(h,imageFile)).status,503);
  assert.equal(await (await h.cached(imageFile)).text(),'damaged image');
  h.setNetwork({available:true});
  const response=await read(h,imageFile);
  assert.equal(response.status,200);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes(imageFile));
  assert.deepEqual(Buffer.from(await (await h.cached(imageFile)).arrayBuffer()),bytes(imageFile));
});

test('RC29 external/out-of-scope requests and unlisted subresources remain unintercepted',()=>{
  const h=harness();
  for(const [url,options] of [
    ['https://other.invalid/karada/'+imageFile,{}],
    ['https://test.invalid/other/'+imageFile,{}],
    ['https://test.invalid/karada-other/'+imageFile,{}],
    ['not-in-package.webp',{mode:'no-cors'}],
    [imageFile,{method:'POST'}]
  ])assert.equal(h.request(url,options).intercepted,false,url);
  assert.deepEqual(h.fetches,[]);
});
