'use strict';
// These tests execute presentation helpers in a VM, not a browser DOM or layout engine.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const D=require('../../src/content.js');
const E=require('../../src/engine.js');
const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
const life=D.journeys.find(j=>j.id==='life');
const dedicated=Object.fromEntries(['birth','childhood','adulthood'].map(id=>[
  id,`assets/art/journey-life-${id}-rc28.webp`
]));
const escape=text=>String(text??'').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');

function sourceOf(name){
  const start=app.indexOf('function '+name+'(');
  assert.ok(start>=0,`presentation helper ${name} exists`);
  const end=app.indexOf('\nfunction ',start+1);
  return app.slice(start,end<0?app.length:end);
}

function harness(){
  const data=E.defaults();
  const progress={index:3,visited:life.nodes.slice(0,4).map(n=>n.id),completed:false};
  const ctx=vm.createContext({
    D,E,data,level:()=>data.settings.level,
    org:id=>D.organs.find(o=>o.id===id),
    esc:escape,rubyText:escape,
    B:(text,act,value='',cls='',attrs='')=>`<button class="btn ${cls}" data-act="${act}" data-val="${value}" ${attrs}>${text}</button>`,
    A:(text,href)=>`<a href="#/${href}">${text}</a>`,
    section:(tag,title,sub)=>`<header>${tag} ${title} ${sub}</header>`,
    panel:text=>`<aside>${text}</aside>`,
    sourceLinks:()=>'',
    organPicture:o=>`<figure data-organ="${o.id}">${o.name}</figure>`,
    getJP:()=>progress,journeyAtlasNav:()=>'',journeyQuiz:null,
    mitosisVisual:()=>'<div data-mitosis-model></div>'
  });
  const artStart=app.indexOf('const artPaths=');
  const artEnd=app.indexOf('Object.assign(artPaths,{life:');
  assert.ok(artStart>=0&&artEnd>artStart,'complete existing organ-art map is available');
  vm.runInContext(app.slice(artStart,artEnd),ctx);
  const start=app.indexOf('const journeyAnswerArtIds=');
  const end=app.indexOf('function journeyCanRevisit(',start);
  assert.ok(start>=0&&end>start,'shared checkpoint helpers are available');
  vm.runInContext(app.slice(start,end),ctx);
  vm.runInContext(sourceOf('journeyThumb'),ctx);
  vm.runInContext(sourceOf('lifeJourneyScene'),ctx);
  vm.runInContext(sourceOf('timeJourney'),ctx);
  return {ctx,data,progress};
}

test('three life-stage scenes are independent supplementary assets and do not replace the atlas',()=>{
  const {ctx,data}=harness();
  const before=JSON.stringify(data);
  const birth=life.nodes.find(n=>n.id==='birth');
  assert.equal(birth.textOnly,true,'the existing scientific data flag is preserved');
  for(const [id,asset] of Object.entries(dedicated)){
    const scene=ctx.journeySceneArt(life,id);
    assert.equal(scene.path,asset);
    assert.equal(scene.stageScene,true);
    assert.equal(scene.roleScene,true,'scene is supplementary, not an anatomical image');
    assert.equal(ctx.journeyAnswerVisual(life,id).path,asset);
    assert.ok(fs.statSync(path.join(root,asset)).size>1000,asset);
    assert.ok(typeof scene.alt==='string'&&scene.alt.length>=4,'scene has an accessible description');
  }
  assert.equal(vm.runInContext("organArtPaths['life-growth']",ctx),'assets/art/atlas-life-growth.webp');
  assert.equal(ctx.journeySceneArt(D.journeys.find(j=>j.id==='nerve'),'sensory').path,
    'assets/art/journey-nerve-sensory-rc27.webp','RC27 nerve scene remains available');
  assert.ok(!ctx.journeySceneArt(life,'unknown'));
  assert.equal(JSON.stringify(data),before);
});

test('all seven life stages explain three levels and all six checkpoints have distinct images with unchanged answers',()=>{
  const {ctx,data}=harness();
  for(const level of [1,2,3]){
    data.settings.level=level;
    const before=JSON.stringify(data);
    const notes=life.nodes.map(n=>ctx.journeyLifeNoteText(life,n.id));
    assert.ok(notes.every(n=>typeof n==='string'&&n.trim().length>=4),`all stages explain level ${level}`);
    assert.equal(new Set(notes).size,7,`stage meanings remain distinct at level ${level}`);
    for(let i=0;i<life.nodes.length-1;i++){
      const current=life.nodes[i],next=life.nodes[i+1],q=ctx.journeyAnswerChoices(life,i);
      const expected=[next,...life.nodes.filter(n=>n.id!==current.id&&n.id!==next.id).slice(0,2)].map(n=>n.id);
      assert.equal(q.answer,next.id);
      assert.deepEqual([...q.options].sort(),expected.sort());
      const arts=q.options.map(id=>ctx.journeyAnswerVisual(life,id));
      assert.ok(arts.every(Boolean));
      assert.equal(new Set(arts.map(a=>a.path)).size,3,`${current.id}: three distinct illustrations`);
      const html=ctx.journeyAnswerCards(life,i,null);
      assert.match(html,/data-illustrated="true"/);
      assert.equal((html.match(/<img\b/g)||[]).length,3);
      assert.equal((html.match(/class="kd-journey-answer-role"/g)||[]).length,3);
    }
    assert.equal(JSON.stringify(data),before,'stage notes and cards do not write learner data');
  }
  assert.ok(!ctx.journeyLifeNoteText(life,'unknown'));
  assert.ok(!ctx.journeyLifeNoteText(D.journeys.find(j=>j.id==='food'),'mouth'));
  let total=0,illustrated=0;
  for(const journey of D.journeys)for(let i=0;i<journey.nodes.length;i++){
    if(!ctx.journeyAnswerChoices(journey,i))continue;
    total++;
    if(ctx.journeyAnswerCards(journey,i,null).includes('data-illustrated="true"'))illustrated++;
  }
  assert.equal(total,45);
  assert.equal(illustrated,31,'RC28 adds five illustrated life questions to the prior 26');
});

test('each failed life scene keeps all choices textual through wrong and correct rerenders without losing explanations',()=>{
  for(const [id,asset] of Object.entries(dedicated)){
    const {ctx,data}=harness();
    const before=JSON.stringify(data);
    const index=life.nodes.findIndex((_,i)=>ctx.journeyAnswerChoices(life,i)?.options.includes(id));
    assert.ok(index>=0,id);
    const q=ctx.journeyAnswerChoices(life,index);
    const choicesBefore=JSON.stringify(q);
    vm.runInContext(`journeyAnswerImageFailures.add(${JSON.stringify(asset)})`,ctx);
    for(const choice of [null,q.options.find(x=>x!==q.answer),q.answer]){
      const html=ctx.journeyAnswerCards(life,index,choice?{id:'life',index,choice}:null);
      assert.match(html,/data-illustrated="false"/);
      assert.equal((html.match(/<img\b/g)||[]).length,0,'a failure cannot reveal only some image choices');
      assert.equal((html.match(/<button\b/g)||[]).length,3);
      assert.equal((html.match(/class="kd-journey-answer-role"/g)||[]).length,3,'stage explanations remain');
      if(choice)assert.match(html,/aria-pressed="true"/);
    }
    for(let i=0;i<life.nodes.length-1;i++)if(ctx.journeyAnswerChoices(life,i).options.includes(id)){
      assert.match(ctx.journeyAnswerCards(life,i,null),/data-illustrated="false"/,'other questions using the failed path remain textual');
    }
    assert.equal(JSON.stringify(ctx.journeyAnswerChoices(life,index)),choicesBefore);
    assert.equal(JSON.stringify(data),before,'failure state is not learner data');
    const fresh=harness();
    assert.match(fresh.ctx.journeyAnswerCards(life,index,null),/data-illustrated="true"/,'new session can retry images');
  }
});

test('birth scene and navigation preserve the placenta-to-lung explanation even when the scene fails',()=>{
  const {ctx,data}=harness();
  const before=JSON.stringify(data),birth=life.nodes[3];
  assert.equal(birth.id,'birth');
  assert.equal(birth.textOnly,true);
  const html=ctx.journeyThumb(life,birth,3);
  assert.match(html,new RegExp(dedicated.birth.replaceAll('.','\\.')));
  assert.match(html,/<img\b/);
  const main=ctx.timeJourney(life);
  assert.match(main,new RegExp(dedicated.birth.replaceAll('.','\\.')));
  assert.match(main,/出生前：胎盤で物質交換/);
  assert.match(main,/出生後：肺でガス交換/);
  assert.match(main,/href="#\/atlas\/resp-lungs"/,'related lung detail remains available');
  assert.match(main,/身長の比較や発達の判定には使いません/,'scene is not a developmental assessment');
  vm.runInContext(`journeyAnswerImageFailures.add(${JSON.stringify(dedicated.birth)})`,ctx);
  const fallback=ctx.journeyThumb(life,birth,3);
  assert.doesNotMatch(fallback,/<img\b/);
  assert.match(fallback,/>4<\/span>/);
  const sceneFallback=ctx.lifeJourneyScene(life,birth);
  assert.doesNotMatch(sceneFallback,/<img\b/);
  assert.match(sceneFallback,/画像を取得できません/);
  assert.match(sceneFallback,/出生前：胎盤で物質交換/);
  assert.match(sceneFallback,/出生後：肺でガス交換/);
  assert.match(sceneFallback,/class="kd-life-stage-summary"/,'stage note survives image failure');
  assert.equal(JSON.stringify(data),before);
});
