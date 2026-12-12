const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'../..'),app=fs.readFileSync(path.join(root,'src/app.js'),'utf8'),D=require('../../src/content.js');const cut=app.slice(app.indexOf('const atlasDiscoveries='),app.indexOf('function atlasRelatedCards(o)'));test('63 organ discovery targets are valid related topics',()=>{assert.equal(D.organs.length,63);assert.match(cut,/o.relatedIds.map\(org\)/);for(const o of D.organs)for(const id of o.relatedIds.slice(0,3))assert.ok(D.organs.some(t=>t.id===id))});test('discovery is in memory; no learner storage writes',()=>{assert.match(cut,/new Map\(\)/);assert.doesNotMatch(cut,/persist\(|localStorage|sessionStorage/);assert.match(app,/if\(a==='atlas-discover'\)/)});test('accessible links and captions survive reveal',()=>{assert.match(cut,/aria-live="polite"/);assert.match(cut,/data-act="atlas-discover"/);assert.match(cut,/rubyText\(t.levels\[0\]\)/);assert.match(app,/atlasTrailPanel\(o.id\)\+atlasDiscoveryPanel\(o\)/)});
const vm=require('node:vm');
function collectionHarness(viewedIds=[]){
 const discovery=app.slice(app.indexOf('const atlasDiscoveries='),app.indexOf('function atlasRelatedCards(o)'));
 const helpers=app.slice(app.indexOf('function collectionDiscoverySummary()'),app.indexOf('function collectionPage()'));
 const ctx=vm.createContext({D,org:id=>D.organs.find(o=>o.id===id),data:{viewedIds},esc:x=>String(x),name:o=>o.name,rubyText:x=>String(x),organArtPaths:Object.fromEntries(D.organs.map(o=>[o.id,'assets/art/museum.webp'])),collectionSystem:'all'});
 vm.runInContext(discovery+helpers,ctx);return ctx;
}
test('RC32 collection deduplicates targets, counts directed cards and resumes a partial theme without changing viewing records',()=>{
 const h=collectionHarness(['digest-mouth','digest-mouth','invalid']);
 const base=JSON.stringify(h.data),o=D.organs.find(o=>o.relatedIds.length>=2);
 const s0=h.collectionDiscoverySummary();
 assert.equal(s0.found,0);assert.equal(s0.targets.length,0);
 assert.equal(s0.total,D.organs.reduce((n,o)=>n+h.atlasDiscoveryTargets(o).length,0));
 assert.ok(s0.next);
 h.o=o;h.target=h.atlasDiscoveryTargets(o)[0];
 vm.runInContext('atlasDiscoveries.set(o.id,new Set([target.id,"invalid"]));',h);
 const s1=h.collectionDiscoverySummary();assert.equal(s1.found,1);assert.equal(s1.targets.length,1);
 assert.equal(s1.next.o.id,o.id);assert.equal(s1.next.remaining,h.atlasDiscoveryTargets(o).length-1);
 const other=D.organs.find(x=>x.id!==o.id&&h.atlasDiscoveryTargets(x).some(t=>t.id===h.target.id));
 if(other){h.other=other;vm.runInContext('atlasDiscoveries.set(other.id,new Set([target.id]));',h);
 const s2=h.collectionDiscoverySummary();assert.equal(s2.found,2);assert.equal(s2.targets.length,1);assert.equal(s2.targets[0].from.length,2);}
 assert.match(h.collectionDiscoveryPanel(),/data-discovered-id=/);
 assert.equal(JSON.stringify(h.data),base);
 vm.runInContext('for(const o of D.organs)atlasDiscoveries.set(o.id,new Set(atlasDiscoveryTargets(o).map(t=>t.id)));',h);
 const all=h.collectionDiscoverySummary();assert.equal(all.found,all.total);assert.equal(all.complete,all.eligible);assert.equal(all.next,null);
 assert.match(h.collectionDiscoveryPanel(),/すべての関連カードを発見/);
 assert.equal(JSON.stringify(h.data),base);
});
test('RC32 system summary reports existing observations only and all represented systems',()=>{
 const h=collectionHarness();const ids=D.organs.filter(o=>o.system==='digest').slice(0,2).map(o=>o.id);
 const html=h.collectionSystemSummary(new Set([...ids,'invalid']));
 assert.match(html,/data-val="digest"/);assert.ok(html.includes('2 / '+D.organs.filter(o=>o.system==='digest').length+' 項目'));
 const systems=new Set(D.organs.map(o=>o.system));
 for(const id of systems)assert.ok(html.includes('data-val="'+id+'"'),id);
 assert.equal((html.match(/data-act="collection-jump-system"/g)||[]).length,systems.size);
});
