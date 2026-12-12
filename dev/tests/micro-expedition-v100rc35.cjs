
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),app=fs.readFileSync(path.join(root,'src/app.js'),'utf8'),D=require('../../src/content.js');
function harness(){
 const code=app.slice(app.indexOf('const scaleTracks='),app.indexOf('function scaleCards()'));
 const h=vm.createContext({esc:String,rubyText:String,A:(t,r)=>'<a href="#/'+r+'">'+t+'</a>',B:(t,a,v,c,attr='')=>'<button data-act="'+a+'" data-val="'+v+'" '+attr+'>'+t+'</button>',main:{dataset:{route:'micro-view/cell/0'}}});
 vm.runInContext(code,h);return h;
}
test('RC35 nine free-view tracks, 29 explicit discoveries, existing images, bounded actions, no duplicate counts',()=>{
 const h=harness(),tracks=vm.runInContext('allScaleTracks',h),qs=vm.runInContext('microExpeditionQuestions',h);
 assert.equal(tracks.length,9);assert.equal(h.microExpeditionTotals().locations,29);assert.equal(h.microExpeditionTotals().found,0);
 for(const t of tracks){
  assert.ok(qs[t.id]);assert.equal(h.microExpeditionNext(t.id),0);
  h.main.dataset.route='micro-view/'+t.id+'/finish';
  assert.equal(h.microExpeditionAction('expedition-quiz',t.id+'|0'),false);
  assert.doesNotMatch(h.microExpeditionRecap(t),/data-act="expedition-quiz"/);
  for(const [i,st] of t.steps.entries()){
   assert.ok(D.organs.some(o=>o.id===st.organ),st.organ);assert.ok(fs.existsSync(path.join(root,st.path)),st.path);
   h.main.dataset.route='micro-view/'+t.id+'/'+i;
   assert.equal(h.microExpeditionAction('expedition-discover',t.id+'|'+i),true);
   assert.equal(h.microExpeditionAction('expedition-discover',t.id+'|'+i),false);
   assert.equal(h.microExpeditionCount(t.id),i+1);
   assert.equal(h.microExpeditionNext(t.id),i===t.steps.length-1?-1:i+1);
  }
  h.main.dataset.route='micro-view/'+t.id+'/finish';
  assert.match(h.microExpeditionRecap(t),/data-act="expedition-quiz"/);
  assert.equal(h.microExpeditionAction('expedition-quiz',t.id+'|'+(1-qs[t.id][1])),true);
  assert.match(h.microExpeditionRecap(t),/もう一度考えよう/);
  assert.equal(h.microExpeditionAction('expedition-quiz',t.id+'|'+qs[t.id][1]),true);
  assert.match(h.microExpeditionRecap(t),/そのとおり/);
  assert.equal(h.microExpeditionAction('expedition-quiz',t.id+'|2'),false);
 }
 assert.equal(h.microExpeditionTotals().complete,9);assert.equal(h.microExpeditionTotals().found,29);
 assert.match(h.microExpeditionOverview(),/29 \/ 29 地点/);
});
test('RC35 overview and comparison do not advance discoveries; actions are route-scoped and do not touch storage',()=>{
 const h=harness(),t=vm.runInContext("scaleTrack('cell')",h);
 assert.match(h.microExpeditionCompare(t,1),/別々の参考イラスト/);assert.equal(h.microExpeditionCompare(t,0),'');
 h.microExpeditionDiscoverPanel(t,1);h.microExpeditionRecap(t);h.microExpeditionOverview();
 assert.equal(h.microExpeditionCount('cell'),0);
 assert.equal(h.microExpeditionAction('expedition-discover','cell|1'),false);
 assert.equal(h.microExpeditionAction('expedition-discover','unknown|0'),false);
 assert.equal(h.microExpeditionAction('expedition-discover','cell|00'),false);
 h.main.dataset.route='micro-view/cell';assert.equal(h.microExpeditionAction('expedition-discover','cell|0'),true);
 assert.equal(h.microExpeditionNext('cell'),1);
 const code=app.slice(app.indexOf('const microExpeditionQuestions='),app.indexOf('function scaleCards()'));
 assert.doesNotMatch(code,/persist\(|localStorage|sessionStorage/);
});
