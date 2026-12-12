
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=fs.readFileSync(path.join(__dirname,'../../src/app.js'),'utf8');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../../release-manifest.json'),'utf8'));
const ctx=vm.createContext({URL,esc:String,section:(_,t,s)=>'<h1>'+t+'</h1><p>'+s+'</p>',A:(t,r)=>'<a href="#/'+r+'">'+t+'</a>'});
vm.runInContext(app.slice(app.indexOf('const paperProducts='),app.indexOf('function usageGuidePage(){')),ctx);
const products=vm.runInContext('paperProducts',ctx);
test('five paper products, verified existing art, no paid links before publication',()=>{
 assert.deepEqual([...products.map(p=>p.id)],['atlas','poster','cards','classroom','complete']);
 for(const p of products){assert.equal(p.noteUrl,null);assert.equal(p.price,null);assert.ok(manifest.files.some(r=>r.path===p.art));assert.equal(ctx.paperProductOffer(p),null);}
 const html=ctx.paperProductsPage();assert.equal((html.match(/data-paper-product=/g)||[]).length,5);
 assert.equal((html.match(/販売準備中<\/p>/g)||[]).length,5);assert.doesNotMatch(html,/href="https?:/);
 assert.match(html,/#\/pack/);assert.match(html,/#\/home/);assert.match(html,/重複/);
});
test('only explicitly configured HTTPS note article with confirmed integer price can link',()=>{
 const url='https://note.com/example/n/n0123456789ab';
 assert.equal(ctx.paperProductOffer({noteUrl:url,price:780}).url,url);
 for(const [noteUrl,price] of [[url,null],[url,0],[url,780.2],['http://note.com/example/n/n0123',780],['https://note.com/example',780],['https://note.com.evil.invalid/example/n/n0123',780],['https://evil.invalid/note.com/example/n/n0123',780],['https://note.com/example/n/n0123?redirect=1',780],['javascript:alert(1)',780]])assert.equal(ctx.paperProductOffer({noteUrl,price}),null,noteUrl);
});
