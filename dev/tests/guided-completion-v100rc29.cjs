'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const D=require('../../src/content.js');
global.KD=D;
const E=require('../../src/engine.js');
const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
const journey=id=>D.journeys.find(j=>j.id===id);
const plain=s=>s.replace(/<rt>[^<]*<\/rt>/g,'').replace(/<[^>]*>/g,'');
const copy=x=>JSON.parse(JSON.stringify(x));

function block(start,end){
  const a=app.indexOf(start),b=app.indexOf(end,a);
  assert.ok(a>=0&&b>a,`source block: ${start}`);
  return app.slice(a,b);
}

function harness(id='food'){
  const initial=E.defaults();
  initial.revision=7;
  initial.viewedIds=[D.organs.find(o=>o.system==='bone').id];
  initial.learningNav={band:'g6',unit:id};
  const old=journey('oxygen');
  initial.journeys.oxygen={index:1,visited:old.nodes.slice(0,2).map(n=>n.id),completed:false};
  initial.labs[D.labs[0].id]={done:true,prediction:0,states:[0,1],modelVersion:1};
  initial.questionStats[D.questions[0].id]=E.recordQuestion({},D.questions[0],false,true);
  const legacy=D.legacyQuestions[0];
  initial.activeSession={kind:'quiz',contentVersion:1,quizBankVersion:1,level:legacy.level,ids:[legacy.id],index:0,correct:0,results:[],hinted:false,answered:false,choices:null,selection:null,order:[]};
  const other=id==='food'?'blood':'food';
  initial.guided={[other]:{index:0,stage:'observe',choice:2,order:[],answers:{[journey(other).nodes[0].id]:2}}};
  assert.ok(E.valid(initial),'fixture including legacy quiz and unfinished other journey is valid');
  const memory=new Map([[E.keys.main,JSON.stringify(initial)],[E.keys.protected,'preserved previous snapshot']]);
  const storage={getItem:k=>memory.has(k)?memory.get(k):null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};
  let saves=0,confirmations=0,accept=true,renders=0;
  const ctx=vm.createContext({
    D,E,data:initial,structuredClone,
    main:{dataset:{route:'guided/'+id},querySelector:()=>null},
    persist:()=>{const result=E.save(storage,ctx.data,ctx.data.revision);assert.equal(result.ok,true,result.error);ctx.data=result.data;saves++;},
    render:()=>{renders++;},
    confirm:()=>{confirmations++;return accept;},
    speak:()=>{},
    // The browser test renders the real diagrams. These stand-ins isolate mission state.
    V:{exchange:()=>'<svg></svg>',circulation:()=>'<svg></svg>'},
    journeyMicro:()=>'',microArt:{},
    digestLocation:()=>'<div class="diagram"></div>',
    organPicture:()=>'<div class="organ-picture"></div>',
    cinemaLink:key=>`<a href="#/cinema/${key}">映像を見る</a>`,
    motionLink:key=>`<a href="#/motion/${key}">動きを見る</a>`,
    journeyThumb:()=>'<span class="kd-journey-thumb" aria-hidden="true"></span>',
    journeysPage:()=>'<h1>旅を選ぶ</h1>'
  });
  vm.runInContext(block('const esc=','function say('),ctx);
  vm.runInContext(block('const motionLessons=','const motionKeys='),ctx);
  vm.runInContext(app.split('\n').find(l=>l.startsWith('const cinemaClips=')),ctx);
  vm.runInContext(app.split('\n').find(l=>l.startsWith('const scienceCinemaKeys=')),ctx);
  vm.runInContext(block('const microTracks=','function scaleStep('),ctx);
  vm.runInContext(block('const guidedWrong=','\nfunction layers('),ctx);
  return {ctx,storage,get data(){return ctx.data;},get saves(){return saves;},get confirmations(){return confirmations;},get renders(){return renders;},set accept(value){accept=value;},snapshot:()=>JSON.stringify([...memory])};
}

function completeState(id,answers){const j=journey(id);return {index:j.nodes.length-1,stage:'done',choice:null,order:j.nodes.map(n=>n.id),...(answers===undefined?{}:{answers})};}

test('both guided journeys preserve answers, unrelated progress and legacy quizzes through prediction, correction and completion at every level',()=>{
  for(const id of ['food','blood'])for(const level of [1,2,3]){
    const h=harness(id),j=journey(id),other=id==='food'?'blood':'food';
    h.data.settings.level=level;
    const unrelated=copy({guided:h.data.guided[other],journeys:h.data.journeys,labs:h.data.labs,questionStats:h.data.questionStats,activeSession:h.data.activeSession,learningNav:h.data.learningNav});
    const expectedAnswers={};
    j.nodes.forEach((n,i)=>{
      const prediction=i%3;
      assert.match(h.ctx.guidedPage(id),/data-act="guided-answer"/);
      h.ctx.guidedAction('guided-answer',id+'|'+prediction);
      expectedAnswers[n.id]=prediction;
      assert.equal(h.data.guided[id].stage,'observe');
      assert.equal(h.data.guided[id].answers[n.id],prediction);
      assert.match(plain(h.ctx.guidedPage(id)),new RegExp(n.levels[level-1].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
      h.ctx.guidedAction('guided-next',id);
    });
    assert.equal(h.data.guided[id].stage,'order');
    const hintBefore=JSON.stringify(h.data),hintStorage=h.snapshot();
    const hint=plain(h.ctx.guidedOrderHelp(j));
    assert.ok(j.nodes.every(n=>hint.includes(n.levels[0])),'role hints reuse the canonical simple explanations');
    assert.equal(JSON.stringify(h.data),hintBefore);
    assert.equal(h.snapshot(),hintStorage);
    for(const n of [...j.nodes].reverse())h.ctx.guidedAction('guided-order',id+'|'+n.id);
    const wrongBefore=JSON.stringify(h.data),savesBefore=h.saves;
    h.ctx.guidedAction('guided-check',id);
    assert.equal(h.data.guided[id].stage,'order');
    assert.equal(JSON.stringify(h.data),wrongBefore,'a wrong sequence remains available for correction');
    assert.equal(h.saves,savesBefore,'checking a wrong sequence never writes progress');
    assert.match(h.ctx.guidedPage(id),/role="status"/);
    h.ctx.guidedAction('guided-clear',id);
    for(const n of j.nodes)h.ctx.guidedAction('guided-order',id+'|'+n.id);
    h.ctx.guidedAction('guided-check',id);
    assert.equal(h.data.guided[id].stage,'done');
    assert.deepEqual(h.data.guided[id].answers,expectedAnswers);
    assert.equal(E.valid(h.data),true);
    assert.deepEqual({guided:h.data.guided[other],journeys:h.data.journeys,labs:h.data.labs,questionStats:h.data.questionStats,activeSession:h.data.activeSession,learningNav:h.data.learningNav},unrelated);
    assert.ok(j.nodes.every(n=>h.data.viewedIds.includes(n.organId)),'normal explicit observation progression is retained');
    const stored=E.read(h.storage);
    assert.equal(stored.blocked,false);
    assert.deepEqual(stored.data,h.data);
  }
});

test('completion recap is read-only, retains wrong predictions, distinguishes legacy missing records and links to real worksheets',()=>{
  for(const id of ['food','blood']){
    const h=harness(id),j=journey(id),answers=Object.fromEntries(j.nodes.map((n,i)=>[n.id,i%3]));
    h.data.guided[id]=completeState(id,answers);
    for(const level of [1,2,3])for(const ruby of [false,true]){
      h.data.settings.level=level;h.data.settings.ruby=ruby;
      const before=JSON.stringify(h.data),stored=h.snapshot();
      const html=h.ctx.guidedPage(id),text=plain(html);
      assert.match(html,/class="panel kd-guided kd-guided-complete"/);
      assert.equal((h.ctx.guidedRecap(j,h.data.guided[id]).match(/class="kd-guided-record-head"/g)||[]).length,j.nodes.length);
      assert.equal((html.match(/data-act="guided-reset"/g)||[]).length,1);
      assert.ok(j.nodes.every(n=>text.includes(n.levels[level-1])));
      assert.equal((text.match(/選んだ予想：/g)||[]).length,j.nodes.filter((n,i)=>i%3!==0).length);
      assert.ok(text.includes(j.nodes.length+' / '+j.nodes.length+' 地点の予想記録'));
      assert.ok(html.includes('href="#/classroom/'+id+'"'));
      assert.ok(html.includes('href="#/learn/g6/'+id+'"'));
      for(const source of j.sourceIds)assert.ok(html.includes(D.sources[source].url));
      assert.ok(text.includes((id==='food'?'赤血球の旅':'食べ物の旅')+'をつづきから'));
      assert.equal(JSON.stringify(h.data),before);
      assert.equal(h.snapshot(),stored);
      assert.equal(h.saves,0);assert.equal(h.confirmations,0);
      for(const match of html.matchAll(/<img src="([^"]+)"/g))assert.ok(fs.existsSync(path.join(root,match[1])),match[1]);
    }
    h.data.guided[id]=completeState(id);
    assert.equal(E.valid(h.data),true,'completed old backups without answers remain valid');
    const legacy=plain(h.ctx.guidedPage(id));
    assert.ok(legacy.includes('0 / '+j.nodes.length+' 地点の予想記録'));
    assert.equal((legacy.match(/予想の記録がない地点/g)||[]).length,j.nodes.length);
    assert.equal((legacy.match(/観察で確かめた地点/g)||[]).length,0,'missing old data is never labelled a wrong prediction');
    assert.equal(h.ctx.guidedCompletion(j,{stage:'order'}),'');
    assert.equal(h.ctx.guidedRecap(j,{stage:'observe'}),'');
    assert.equal(h.ctx.guidedCompletion(journey('nerve'),{stage:'done'}),'');
  }
});

test('the selected matching unit is retained without changing the learning band or an unfinished second mission',()=>{
  const h=harness('blood');
  h.data.guided.blood=completeState('blood',{});
  const matches=D.learningBands.flatMap(b=>b.units.filter(u=>u.steps.some(s=>s.route==='guided/blood')).map(u=>({b,u})));
  assert.ok(matches.length>0);
  for(const {b,u} of matches){
    h.data.learningNav={band:b.id,unit:u.id};
    const before=JSON.stringify(h.data);
    assert.ok(h.ctx.guidedPage('blood').includes('href="#/learn/'+b.id+'/'+u.id+'"'));
    assert.equal(JSON.stringify(h.data),before);
  }
  h.data.guided.food=completeState('food');
  assert.ok(plain(h.ctx.guidedPage('blood')).includes('食べ物の旅のふりかえりを見る'));
  delete h.data.guided.food;
  assert.ok(plain(h.ctx.guidedPage('blood')).includes('食べ物の旅へ出発する'));
  assert.equal(h.saves,0);
});

test('observation return bookmarks survive valid observation routes, expire on departure or progress change and never enter storage',()=>{
  const h=harness('food');
  h.ctx.guidedAction('guided-answer','food|2');
  const before=JSON.stringify(h.data),stored=h.snapshot(),saves=h.saves;
  const valid=['atlas/digest-mouth','micro/gut','micro/gut/0','micro/gut/4','micro-view/blood/0','micro-view/digestion/3','micro-view/blood/finish','motion/heart','motion/heart/film','motion/heart/mission','cinema/peristalsis'];
  for(const route of valid){
    assert.equal(h.ctx.guidedObservationRoute(route),true,route);
    h.ctx.main.dataset.route='guided/food';
    assert.equal(h.ctx.rememberGuidedObservation(route),true,route);
    h.ctx.main.dataset.route=route;
    const returned=h.ctx.guidedObservationReturn(route);
    assert.match(returned,/class="panel kd-guided-return"/);
    assert.ok(returned.includes('href="#/guided/food"'));
    assert.ok(plain(returned).includes('地点 1：'));
    assert.ok(h.ctx.guidedObservationReturn('atlas/circ-heart'),'nested observation keeps the original bookmark');
  }
  assert.equal(JSON.stringify(h.data),before);
  assert.equal(h.snapshot(),stored);
  assert.equal(h.saves,saves);
  assert.equal(h.ctx.guidedObservationReturn('home'),'');
  assert.equal(h.ctx.guidedObservationReturn('atlas/digest-mouth'),'','departure permanently clears the old bookmark');
  const invalid=['atlas/missing','atlas/digest-mouth/0','atlas/<script>','atlas/%22','micro/gut/5','micro/missing','micro-view/blood/99','micro-view/blood/00','motion/missing','motion/villi/film','cinema/heart/0','https://example.com','guided/blood','atlas/digest-mouth/0/1'];
  for(const route of invalid){h.ctx.main.dataset.route='guided/food';assert.equal(h.ctx.guidedObservationRoute(route),false,route);assert.equal(h.ctx.rememberGuidedObservation(route),false,route);}
  h.ctx.main.dataset.route='guided/food';h.ctx.rememberGuidedObservation('atlas/digest-mouth');
  h.data.guided.food.index=1;
  assert.equal(h.ctx.guidedObservationReturn('atlas/digest-mouth'),'','an advanced mission must not show a stale location');
  h.data.guided.food=completeState('food');
  assert.equal(h.ctx.rememberGuidedObservation('atlas/circ-heart'),true);
  assert.ok(plain(h.ctx.guidedObservationReturn('atlas/circ-heart')).includes('旅のふりかえりに戻る'));
  h.ctx.main.dataset.route='guided/blood/extra';
  assert.equal(h.ctx.rememberGuidedObservation('atlas/circ-heart'),false);
});

test('replay requires the existing confirmation and only resets the current mission; stale and malformed actions do nothing',()=>{
  const h=harness('food');
  h.data.guided.food=completeState('food',{mouth:2});
  const before=JSON.stringify(h.data),stored=h.snapshot();
  h.accept=false;h.ctx.guidedAction('guided-reset','food');
  assert.equal(h.confirmations,1);assert.equal(h.saves,0);
  assert.equal(JSON.stringify(h.data),before);assert.equal(h.snapshot(),stored);
  h.accept=true;
  const unrelated=copy(h.data);delete unrelated.guided.food;delete unrelated.revision;delete unrelated.updatedAt;
  h.ctx.guidedAction('guided-reset','food');
  assert.equal(h.confirmations,2);assert.equal(h.saves,1);
  assert.deepEqual(h.data.guided.food,{index:0,stage:'predict',choice:null,order:[],answers:{}});
  const after=copy(h.data);delete after.guided.food;delete after.revision;delete after.updatedAt;
  assert.deepEqual(after,unrelated);
  assert.ok(E.valid(h.data));
  const stable=JSON.stringify(h.data),stableStore=h.snapshot(),stableSaves=h.saves;
  for(const value of ['food|','food|00','food|-1','food|3','missing|0',null,{}])h.ctx.guidedAction('guided-answer',value);
  h.ctx.main.dataset.route='atlas/digest-mouth';h.ctx.guidedAction('guided-reset','food');h.ctx.guidedAction('guided-answer','food|0');
  assert.equal(JSON.stringify(h.data),stable);assert.equal(h.snapshot(),stableStore);assert.equal(h.saves,stableSaves);assert.equal(h.confirmations,2);
});


test('RC31 connection questions render six real organ/image links and permit correction without storage mutation',()=>{
 for(const id of ['food','blood']){
  const h=harness(id),other=id==='food'?'blood':'food';
  assert.equal(h.ctx.guidedConnectionPanel(journey(id),{stage:'predict'}),'');
  h.data.guided[id]=completeState(id,{});
  const before=JSON.stringify(h.data),stored=h.snapshot();
  const getCards=()=>vm.runInContext('guidedConnectionCards',h.ctx)[id];
  assert.equal(getCards().length,3);
  for(const [i,q] of getCards().entries()){
   assert.ok(D.organs.some(o=>o.id===q.organ));
   assert.ok(fs.existsSync(path.join(root,q.art)));
   assert.ok([0,1].includes(q.correct));
   h.ctx.guidedConnectionAction(id+'|'+i+'|'+(1-q.correct));
   assert.ok(plain(h.ctx.guidedPage(id)).includes(q.hint));
   h.ctx.guidedConnectionAction(id+'|'+i+'|'+q.correct);
   assert.ok(plain(h.ctx.guidedPage(id)).includes(q.answer));
  }
  assert.ok(plain(h.ctx.guidedPage(id)).includes('正解 3 / 3'));
  for(const v of ['food|00|0','blood|3|0',other+'|0|0',null,{}])h.ctx.guidedConnectionAction(v);
  assert.ok(plain(h.ctx.guidedPage(id)).includes('正解 3 / 3'));
  assert.equal(JSON.stringify(h.data),before);assert.equal(h.snapshot(),stored);assert.equal(h.saves,0);
  assert.equal(h.ctx.guidedConnectionPanel(journey(other),{stage:'predict'}),'');
  h.accept=false;h.ctx.guidedAction('guided-reset',id);assert.ok(plain(h.ctx.guidedPage(id)).includes('正解 3 / 3'));
  h.accept=true;h.ctx.guidedAction('guided-reset',id);
  h.data.guided[id]=completeState(id,{});
  assert.ok(plain(h.ctx.guidedPage(id)).includes('正解 0 / 3'));
 }
});
