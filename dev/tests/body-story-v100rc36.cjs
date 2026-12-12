
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),app=fs.readFileSync(path.join(root,'src/app.js'),'utf8'),D=require('../../src/content.js');
function harness(){
 const code=app.slice(app.indexOf('const bodyStoryCases='),app.indexOf('function crossGallery()'));
 const h=vm.createContext({esc:String,rubyText:String,A:(t,r)=>'<a href="#/'+r+'">'+t+'</a>',B:(t,a,v,c,attr='')=>'<button data-act="'+a+'" data-val="'+v+'" '+attr+'>'+t+'</button>',section:(a,b,c)=>'<h1>'+b+'</h1><p>'+c+'</p>',sourceLinks:ids=>ids.join(','),render:()=>{},confirm:()=>true,main:{dataset:{route:'body-story/lunch'},querySelector:()=>null}});
 vm.runInContext(code,h);return h;
}
test('RC36 story assets and references exist; evidence gates all nine questions and preserves first answers',()=>{
 const h=harness(),cases=vm.runInContext('bodyStoryCases',h);assert.equal(cases.length,3);
 for(const m of cases){
  assert.equal(m.steps.length,3);assert.ok(fs.existsSync(path.join(root,m.art)));
  for(const id of m.sources)assert.ok(D.sources[id],id);
  const s=h.bodyStoryFresh();
  for(const st of m.steps){
   assert.equal(st.evidence.length,2);assert.equal(st.choices.length,3);assert.ok([0,1,2].includes(st.correct));
   for(const e of st.evidence)assert.ok(fs.existsSync(path.join(root,e[1])),e[1]);
   assert.equal(h.bodyStoryApply(m,s,'story-answer',st.correct),false);
   assert.equal(h.bodyStoryApply(m,s,'story-next',null),false);
   assert.equal(h.bodyStoryApply(m,s,'story-discover',0),true);
   assert.equal(h.bodyStoryApply(m,s,'story-discover',0),false);
   assert.equal(h.bodyStoryApply(m,s,'story-answer',st.correct),false);
   assert.equal(h.bodyStoryApply(m,s,'story-discover',1),true);
   const wrong=(st.correct+1)%3;
   assert.equal(h.bodyStoryApply(m,s,'story-answer',wrong),true);
   assert.equal(h.bodyStoryApply(m,s,'story-next',null),false);
   assert.equal(h.bodyStoryApply(m,s,'story-answer',st.correct),true);
   assert.equal(s.scenes[s.index].first,wrong);assert.equal(s.scenes[s.index].choice,st.correct);
   assert.equal(h.bodyStoryApply(m,s,'story-answer',wrong),false);
   assert.equal(h.bodyStoryApply(m,s,'story-next',null),true);
  }
  assert.equal(s.index,3);assert.equal(h.bodyStoryProgress(m,s),6);assert.equal(h.bodyStoryApply(m,s,'story-next',null),false);
 }
});
test('RC36 native route guards, completion recap, reset isolation and read-only UI',()=>{
 const h=harness(),cases=vm.runInContext('bodyStoryCases',h);
 assert.match(h.bodyStoryOverview(),/0 \/ 3 ミッション/);
 for(const m of cases){
  h.main.dataset.route='body-story/'+m.id;
  assert.doesNotMatch(h.bodyStoryPage(m.id),/data-act="story-answer"/);
  for(const st of m.steps){
   h.bodyStoryAction('story-discover',m.id+'|0');h.bodyStoryAction('story-discover',m.id+'|1');
   assert.match(h.bodyStoryPage(m.id),/data-act="story-answer"/);
   h.bodyStoryAction('story-answer',m.id+'|'+((st.correct+1)%3));
   assert.match(h.bodyStoryPage(m.id),/もう一度考えよう/);
   h.bodyStoryAction('story-answer',m.id+'|'+st.correct);h.bodyStoryAction('story-next',m.id);
  }
  assert.match(h.bodyStoryPage(m.id),/ミッション解決/);assert.match(h.bodyStoryPage(m.id),/最初の回答で正解：0 \/ 3 問/);
 }
 assert.match(h.bodyStoryOverview(),/3 \/ 3 ミッション · 発見 18 \/ 18 枚/);
 h.main.dataset.route='home';h.bodyStoryAction('story-reset','lunch');assert.equal(h.bodyStoryState('lunch').index,3);
 h.main.dataset.route='body-story/lunch';h.bodyStoryAction('story-reset','lunch');assert.equal(h.bodyStoryState('lunch').index,0);assert.equal(h.bodyStoryState('catch').index,3);
 assert.doesNotMatch(app.slice(app.indexOf('const bodyStoryCases='),app.indexOf('function crossGallery()')),/persist\(|localStorage|sessionStorage/);
});
