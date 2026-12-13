const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'release-manifest.json'),'utf8'));
const code=app.slice(app.indexOf('const bodyExplorerTracks='),app.indexOf('// end body explorer'));
const h=vm.createContext({esc:String,rubyText:String,section:(_,t,s)=>'<h1>'+t+'</h1><p>'+s+'</p>',A:(t,r)=>'<a href="#/'+r+'">'+t+'</a>'});
vm.runInContext(code,h);
const tracks=vm.runInContext('bodyExplorerTracks',h);
test('six systems and eighteen distinct observation stages use verified existing assets',()=>{
 assert.deepEqual([...tracks.map(t=>t.id)],['bone','muscle','circulation','respiration','digestion','urinary']);
 assert.equal(new Set(tracks.flatMap(t=>t.steps.map(s=>s.art))).size,18);
 for(const t of tracks){assert.equal(t.steps.length,3);assert.match(t.follow,/^[a-z-]+(?:\/[a-z0-9-]+)+$/);for(const s of t.steps){assert.ok(manifest.files.some(f=>f.path===s.art));assert.ok(fs.existsSync(path.join(root,s.art)));assert.ok(typeof s.title==='string'&&s.title.trim().length>=2,`title: ${t.id}`);for(const k of ['basic','advanced','question','answer'])assert.ok(typeof s[k]==='string'&&s[k].trim().length>3,`${t.id}: ${k}`);}}
});
test('each stage has two distinct explanation modes, linked next/back and accessible answer',()=>{
 for(const t of tracks)for(let i=0;i<3;i++)for(const mode of ['basic','advanced']){
   const html=h.bodyExplorerPage(t.id,String(i),mode);
   assert.ok(html.includes('data-body-stage="'+i+'"'));assert.ok(html.includes('data-body-mode="'+mode+'"'));
   assert.ok(html.includes(t.steps[i][mode]));assert.ok(html.includes(t.steps[i].answer));
   assert.match(html,/aria-current="step"/);assert.match(html,/<summary>答えを確かめる<\/summary>/);
   assert.ok(html.includes('#/body-explorer/'+t.id+'/'+i+'/'+(mode==='basic'?'advanced':'basic')));
   if(i<2)assert.ok(html.includes('#/body-explorer/'+t.id+'/'+(i+1)+'/'+mode));
   else assert.ok(html.includes('#/'+t.follow));
   assert.match(html,/回転可能な3Dモデルではありません/);
 }
});
test('invalid routes are bounded; no storage or paid links',()=>{
 assert.equal(h.bodyExplorerState('bone','99','unknown').index,0);
 assert.equal(h.bodyExplorerState('bone','2','unknown').mode,'basic');
 assert.equal(h.bodyExplorerState('__proto__','2','advanced').track,null);
 assert.equal((h.bodyExplorerPage('nope').match(/data-body-track=/g)||[]).length,6);
 assert.doesNotMatch(code,/localStorage|sessionStorage|persist\(|https?:|data-act=/);
});

const compareCode=app.slice(app.indexOf('const bodyComparePairs='),app.indexOf('// end body compare'));
vm.runInContext(compareCode,h);
const pairs=vm.runInContext('bodyComparePairs',h);
test('six curated cross-system pairs reference real distinct stages and assets',()=>{
 assert.deepEqual([...pairs.map(p=>p.id)],['bone-muscle','lung-heart','gut-blood','kidney-blood','lung-gut','muscle-blood']);
 const used=new Set();
 for(const p of pairs){
   assert.equal(p.sides.length,2);
   assert.notEqual(p.sides[0].track,p.sides[1].track);
   for(const side of p.sides){const x=h.bodyCompareSide(side);used.add(x.track.id);assert.ok(manifest.files.some(f=>f.path===x.step.art));assert.ok(side.role.trim());}
   for(const k of ['basic','advanced','question','hint','answer'])assert.ok(p[k].trim().length>3,k);
   assert.notEqual(p.basic,p.advanced);
   assert.match(p.follow,/^[a-z-]+\/[a-z0-9-]+$/);
 }
 assert.equal(used.size,6);
});
test('both levels display two labeled panels, independent illustrations and exact return routes',()=>{
 for(const p of pairs)for(const mode of ['basic','advanced']){
   const html=h.bodyComparePage(p.id,mode);
   assert.equal((html.match(/data-compare-side=/g)||[]).length,2);
   assert.ok(html.includes('data-compare-mode="'+mode+'"'));
   assert.ok(html.includes(p[mode]));assert.ok(html.includes(p.hint));assert.ok(html.includes(p.answer));
   assert.ok(html.includes('data-compare-hint'));assert.ok(html.includes('data-compare-answer'));
   assert.match(html,/大きさ・倍率・実際の位置関係を直接比較する図ではありません/);
   for(const side of p.sides)assert.ok(html.includes('#/body-explorer/'+side.track+'/'+side.stage+'/'+mode));
   assert.ok(html.includes('#/body-compare/'+p.id+'/'+(mode==='basic'?'advanced':'basic')));
   assert.ok(html.includes('#/'+p.follow));
 }
});
test('comparison navigation is bounded, read-only and offers relevant pairs',()=>{
 assert.equal(h.bodyCompareState('__proto__','advanced').pair,null);
 assert.equal(h.bodyCompareState('lung-heart','bad').mode,'basic');
 assert.equal((h.bodyComparePage('bad').match(/data-body-pair=/g)||[]).length,6);
 assert.match(h.bodyCompareEntry('respiration','advanced'),/#\/body-compare\/lung-heart\/advanced/);
 assert.match(h.bodyCompareEntry('respiration','advanced'),/#\/body-compare\/lung-gut\/advanced/);
 assert.doesNotMatch(h.bodyCompareEntry('respiration','advanced'),/bone-muscle/);
 assert.doesNotMatch(compareCode,/localStorage|sessionStorage|persist\(|https?:|data-act=/);
});

const missionCode=app.slice(app.indexOf('const bodyLinkMissions='),app.indexOf('// end body link mission'));
vm.runInContext(missionCode,h);
const missions=vm.runInContext('bodyLinkMissions',h);
test('four missions contain twelve questions, valid related observation and comparison routes',()=>{
 assert.deepEqual([...missions.map(m=>m.id)],['lunch','stairs','breath','water']);
 for(const m of missions){
  assert.equal(m.steps.length,3);assert.ok(pairs.some(p=>p.id===m.compare));
  assert.deepEqual([...m.steps.map(q=>q.correct)].sort(),[0,1,2]);
  for(const q of m.steps){assert.equal(q.choices.length,3);assert.equal(new Set(q.choices.map(c=>c.label)).size,3);assert.ok(manifest.files.some(f=>f.path===h.bodyCompareSide(q).step.art));for(const c of q.choices){assert.ok(c.label.trim());assert.ok(c.feedback.trim());}assert.ok(q.hint.trim());}
 }
});
test('unanswered, correct and incorrect choices display distinct feedback and appropriate navigation',()=>{
 for(const m of missions)for(let i=0;i<3;i++){
  const initial=h.bodyLinkMissionPage(m.id,String(i));
  assert.equal((initial.match(/data-link-choice=/g)||[]).length,3);
  assert.doesNotMatch(initial,/data-link-result=/);
  for(let c=0;c<3;c++){
   const html=h.bodyLinkMissionPage(m.id,String(i),String(c));
   assert.ok(html.includes(qLabel(m.steps[i],c)));
   assert.ok(html.includes(m.steps[i].choices[c].feedback));
   assert.ok(html.includes('data-link-result="'+(c===m.steps[i].correct?'correct':'retry')+'"'));
   assert.ok(html.includes('#/body-explorer/'+m.steps[i].track+'/'+m.steps[i].stage+'/basic'));
   if(c===m.steps[i].correct)assert.ok(html.includes(i===2?'まとめへ →':'次の発問へ →'));
   else {assert.ok(html.includes('選び直す'));assert.doesNotMatch(html,/次の発問へ →|まとめへ →/);}
  }
 }
 function qLabel(q,c){return q.choices[c].label}
});
test('summary is reviewable and route input is bounded; no stored score or external links',()=>{
 for(const m of missions){const html=h.bodyLinkMissionPage(m.id,'review');assert.ok(html.includes(m.summary));assert.ok(html.includes(m.reflection));assert.ok(html.includes('#/body-compare/'+m.compare+'/basic'));assert.ok(html.includes('#/'+m.follow));}
 assert.equal(h.bodyLinkMissionState('__proto__','0','0').mission,null);
 assert.equal(h.bodyLinkMissionState('lunch','99','0').choice,null);
 assert.equal(h.bodyLinkMissionState('lunch','1','99').choice,null);
 assert.equal(h.bodyLinkMissionState('lunch','review','0').choice,null);
 assert.equal((h.bodyLinkMissionPage('bad').match(/data-link-mission=/g)||[]).length,4);
 assert.doesNotMatch(missionCode,/localStorage|sessionStorage|persist\(|https?:|data-act=/);
});
