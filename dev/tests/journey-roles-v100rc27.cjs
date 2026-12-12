'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const D=require('../../src/content.js');
const E=require('../../src/engine.js');
const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
const nerve=D.journeys.find(j=>j.id==='nerve');
const dedicated={
  sensory:'assets/art/journey-nerve-sensory-rc27.webp',
  motor:'assets/art/journey-nerve-motor-rc27.webp'
};

function harness(){
  const data=E.defaults();
  const ctx=vm.createContext({
    E,data,level:()=>data.settings.level,
    org:id=>D.organs.find(o=>o.id===id),
    organArtPaths:Object.fromEntries(D.organs.map(o=>[o.id,o.id+'.webp'])),
    esc:s=>String(s??''),rubyText:s=>String(s??''),
    B:(text,act,value,cls,attrs)=>`<button class="btn ${cls}" data-act="${act}" data-val="${value}" ${attrs}>${text}</button>`
  });
  const start=app.indexOf('const journeyAnswerArtIds=');
  const end=app.indexOf('function journeyCanRevisit(',start);
  assert.ok(start>=0&&end>start,'journey checkpoint helpers are present');
  vm.runInContext(app.slice(start,end),ctx);
  return {ctx,data};
}

test('nerve roles describe all six stages at three levels without changing learner data',()=>{
  const {ctx,data}=harness();
  for(const level of [1,2,3]){
    data.settings.level=level;
    for(const ruby of [true,false]){
      data.settings.ruby=ruby;
      const before=JSON.stringify(data);
      const roles=nerve.nodes.map(n=>ctx.journeyNerveRoleText(nerve,n.id));
      assert.ok(roles.every(t=>typeof t==='string'&&t.trim().length>=4),`complete roles at level ${level}`);
      assert.equal(new Set(roles).size,6,`distinct roles at level ${level}`);
      assert.match(roles[1],/知らせ|しらせ|情報|じょうほう|感覚|かんかく|脊髄|せきずい/);
      assert.match(roles[4],/筋肉|きんにく|骨格筋/);
      assert.equal(JSON.stringify(data),before,'roles are presentation-only');
    }
  }
  assert.ok(!ctx.journeyNerveRoleText(nerve,'missing'));
  assert.ok(!ctx.journeyNerveRoleText(D.journeys.find(j=>j.id==='food'),'mouth'));
});

test('dedicated sensory and motor scenes make all five existing nerve checkpoints distinguishable',()=>{
  const {ctx}=harness();
  assert.equal(nerve.nodes.find(n=>n.id==='sensory').organId,'nerve-peripheral');
  assert.equal(nerve.nodes.find(n=>n.id==='motor').organId,'nerve-peripheral');
  for(const [id,p] of Object.entries(dedicated)){
    const art=ctx.journeyAnswerVisual(nerve,id);
    assert.equal(art.path,p);
    assert.equal(art.roleScene,true,'supplemental role scene is not a precise anatomy diagram');
    assert.ok(fs.statSync(path.join(root,p)).size>1000,p);
  }
  let questions=0;
  for(let i=0;i<nerve.nodes.length;i++){
    const q=ctx.journeyAnswerChoices(nerve,i);
    if(i===nerve.nodes.length-1){assert.equal(q,null);continue;}
    const current=nerve.nodes[i],next=nerve.nodes[i+1];
    const original=[next,...nerve.nodes.filter(n=>n.id!==current.id&&n.id!==next.id).slice(0,2)].map(n=>n.id);
    assert.equal(q.answer,next.id);
    assert.deepEqual([...q.options].sort(),original.sort());
    const arts=q.options.map(id=>ctx.journeyAnswerVisual(nerve,id));
    assert.ok(arts.every(Boolean));
    assert.equal(new Set(arts.map(a=>a.path)).size,3,`distinct choices at ${current.id}`);
    const html=ctx.journeyAnswerCards(nerve,i,null);
    assert.equal((html.match(/<img\b/g)||[]).length,3);
    assert.equal((html.match(/class="kd-journey-answer-role"/g)||[]).length,3);
    questions++;
  }
  assert.equal(questions,5);
});

test('a failed supplemental image keeps all choices textual after repeated renders while roles and answers remain',()=>{
  const {ctx,data}=harness();
  const before=JSON.stringify(data);
  const question=ctx.journeyAnswerChoices(nerve,3);
  vm.runInContext(`journeyAnswerImageFailures.add(${JSON.stringify(dedicated.sensory)})`,ctx);
  for(const choice of [null,'touch','motor']){
    const jq=choice?{id:'nerve',index:3,choice}:null;
    const html=ctx.journeyAnswerCards(nerve,3,jq);
    assert.match(html,/data-illustrated="false"/);
    assert.equal((html.match(/<img\b/g)||[]).length,0,'all three images stay absent after rerender');
    assert.equal((html.match(/class="kd-journey-answer-role"/g)||[]).length,3,'roles remain visible');
    assert.equal((html.match(/<button\b/g)||[]).length,3);
  }
  const nextHtml=ctx.journeyAnswerCards(nerve,4,null);
  assert.equal((nextHtml.match(/<img\b/g)||[]).length,0,'another checkpoint using the same failed path is textual');
  assert.equal(JSON.stringify(ctx.journeyAnswerChoices(nerve,3)),JSON.stringify(question),'grading and order are unchanged');
  assert.equal(JSON.stringify(data),before,'failure tracking and rendering never enter saved learner data');
  vm.runInContext('journeyAnswerImageFailures.clear()',ctx);
  assert.equal((ctx.journeyAnswerCards(nerve,3,null).match(/<img\b/g)||[]).length,3,'a fresh in-memory failure state permits images again');
});
