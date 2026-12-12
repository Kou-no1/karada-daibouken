
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=fs.readFileSync(path.join(__dirname,'../../src/app.js'),'utf8');
function harness(initial){
 let raw=initial,readsFail=false,writes=0,downloads=[],reloads=0,allowed=false;
 const storage={getItem:()=>{if(readsFail)throw Error('unavailable');return raw;}};
 const h=vm.createContext({storage,E:{keys:{main:'save'},save:(_,d,rev)=>{writes++;raw=JSON.stringify({...d,revision:rev+1});return {ok:true,data:JSON.parse(raw)};}},data:{revision:17},blocked:false,warning:'',revision:17,quiz:null,say:()=>{},render:()=>{},esc:String,A:(t,r)=>'<a>'+t+'</a>',B:(t,a)=>'<button data-act="'+a+'">'+t+'</button>',download:(s,name)=>downloads.push({s,name}),confirm:()=>allowed,location:{reload:()=>reloads++}});
 const code=app.slice(app.indexOf('function recordMainSnapshot()'),app.indexOf('function visit(id)'));
 const replace=app.slice(app.indexOf('function replaceRecord(d)'),app.indexOf('function saveQuiz()'));
 vm.runInContext(code+replace,h);
 return {h,storage,external:x=>raw=x,fail:()=>readsFail=true,writes:()=>writes,raw:()=>raw,downloads,reloads:()=>reloads,allow:()=>allowed=true};
}
test('RC40 a stale tab cannot normally save or overwrite through restore/reset, even before the storage event',()=>{
 const x=harness('{"revision":17}');x.external('{"revision":18}');
 x.h.replaceRecord({revision:1});
 assert.equal(x.writes(),0);assert.equal(x.raw(),'{"revision":18}');
 assert.equal(x.h.blocked,true);assert.match(x.h.recordWarningPanel(),/最新の記録を読み込み直す/);
 x.h.persist();assert.equal(x.writes(),0);
 x.h.recordConflictAction('record-export-tab');
 assert.equal(x.downloads[0].name,'karada-daibouken-tab-unsaved.json');
 assert.equal(JSON.parse(x.downloads[0].s).revision,17);
 x.h.recordConflictAction('record-reload');assert.equal(x.reloads(),0);
 x.allow();x.h.recordConflictAction('record-reload');assert.equal(x.reloads(),1);
});
test('RC40 event handles deletion and same-revision replacement, ignores unrelated storage events, and permits intentional recovery of a stable corrupt record',()=>{
 const a=harness('bad raw');
 assert.equal(a.h.recordStorageEvent({storageArea:{},key:'save'}),false);
 assert.equal(a.h.recordStorageEvent({storageArea:a.storage,key:'other'}),false);
 a.h.replaceRecord({revision:2});assert.equal(a.writes(),1);assert.equal(a.h.recordVerifyBaseline(),true);
 const b=harness('{"revision":17,"old":true}');b.external('{"revision":17,"old":false}');
 assert.equal(b.h.recordStorageEvent({storageArea:b.storage,key:'save'}),true);
 assert.equal(b.h.recordStorageEvent({storageArea:b.storage,key:'save'}),false);
 const c=harness('{"revision":17}');c.external(null);assert.equal(c.h.recordStorageEvent({storageArea:c.storage,key:null}),true);
 const d=harness('{"revision":17}');d.fail();d.h.replaceRecord({});assert.equal(d.writes(),0);
});
