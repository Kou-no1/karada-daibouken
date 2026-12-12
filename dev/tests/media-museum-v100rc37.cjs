
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
function harness(){
 const code=app.slice(app.indexOf('const museumExhibits='),app.indexOf('function precisionPage()'));
 const h=vm.createContext({esc:String,rubyText:String,A:(t,r)=>'<a href="#/'+r+'">'+t+'</a>',B:(t,a,v,c,attr='')=>'<button data-act="'+a+'" data-val="'+v+'" '+attr+'>'+t+'</button>',section:(a,b,c)=>'<h1>'+b+'</h1><p>'+c+'</p>',main:{dataset:{route:'museum'}}});
 // Minimal deterministic art metadata; native browser tests verify the actual assets.
 h.hiResArt=Object.fromEntries(['heart','alveoli','villi','synapse','muscle','bone','cell','kidney','mito','liver','islet','blood-cells'].map(k=>[k,{path:'assets/art/zoom-'+k+'.webp',w:1536,h:1024,explain:'説明',note:'参考図'}]));
 h.cinemaClips=Object.fromEntries(['heart','breath','peristalsis','elbow','synapse','mitosis'].map(k=>[k,{title:k,poster:'assets/video/'+k+'-poster.webp',duration:8}]));
 h.cinemaAudit=Object.fromEntries(Object.keys(h.cinemaClips).map(k=>[k,{kind:'模式映像',limit:'実測ではない'}]));
 vm.runInContext(code,h);return h;
}
test('RC37 14 exhibits, 12 precision entries, six distinct existing clips, bounded routes and filters',()=>{
 const h=harness(),rows=vm.runInContext('museumExhibits',h);
 assert.equal(rows.length,14);assert.equal(new Set(rows.map(x=>x.id)).size,14);
 assert.equal(h.museumGalleryRows('precision').length,12);assert.equal(h.museumGalleryRows('video').length,7);assert.equal(new Set(rows.filter(x=>x.clip).map(x=>x.clip)).size,6);
 assert.equal(h.museumGalleryRows('model').length,9);
 for(const x of rows){
  if(!x.artKey)assert.ok(fs.existsSync(path.join(root,x.art)));
  for(const r of h.museumRoutes(x))assert.match(r,/^[a-z-]+(?:\/[a-z0-9-]+){0,2}$/);
  const html=h.museumPage(x.id);assert.match(html,/形を見つける/);
  if(x.clip){assert.ok(fs.existsSync(path.join(root,'assets/video',x.clip+'.mp4')));assert.ok(html.includes('cinema/'+x.clip));}else{assert.match(html,/専用MP4は未収録/);assert.doesNotMatch(html,/data-museum-destination="cinema\//);}
 }
 assert.equal(h.museumFilterAction('video'),true);assert.match(h.museumPage(),/7 \/ 14 展示/);assert.equal(h.museumFilterAction('bad'),false);
});
test('RC37 return context accepts only exact exhibit links and clears on departure',()=>{
 const h=harness();
 assert.equal(h.museumAcceptOrigin('alveoli','cinema/breath','museum/alveoli'),true);
 assert.match(h.museumReturn('cinema/breath'),/museum\/alveoli/);
 assert.equal(h.museumReturn('home'),'');assert.equal(h.museumReturn('cinema/breath'),'');
 assert.equal(h.museumAcceptOrigin('heart','cinema/breath','museum/heart'),false);
 assert.equal(h.museumAcceptOrigin('heart','cinema/heart','home'),false);
 assert.equal(h.museumAcceptOrigin('heart','https://example.com','museum/heart'),false);
 assert.equal(h.museumCandidates('cinema','breath').length,2);
 assert.match(h.museumPage('alveoli'),/関連する別の観察テーマ/);
 assert.doesNotMatch(app.slice(app.indexOf('const museumExhibits='),app.indexOf('function precisionPage()')),/persist\(|localStorage|sessionStorage/);
});
