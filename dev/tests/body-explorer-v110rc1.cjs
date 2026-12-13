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
 for(const t of tracks){assert.equal(t.steps.length,3);assert.match(t.follow,/^[a-z-]+(?:\/[a-z0-9-]+)+$/);for(const s of t.steps){assert.ok(manifest.files.some(f=>f.path===s.art));assert.ok(fs.existsSync(path.join(root,s.art)));for(const k of ['title','basic','advanced','question','answer'])assert.ok(s[k].length>3);}}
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
