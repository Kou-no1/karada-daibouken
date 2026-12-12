
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=fs.readFileSync(path.join(__dirname,'../../src/app.js'),'utf8');
test('RC39 catalogue includes every extra activity exactly once and preserves direct destinations',()=>{
 const code=app.slice(app.indexOf('const moreEntrances='),app.indexOf('// v0.4.6: grade choice'));
 const ctx=vm.createContext({rubyText:String,homeActionCard:c=>'<a href="#/'+c.route+'" data-cta="'+c.id+'">'+c.title+'</a>'});
 vm.runInContext(code,ctx);
 const rows=vm.runInContext('moreEntrances',ctx),groups=vm.runInContext('homeActivityGroups',ctx),ids=groups.flatMap(g=>g[3]);
 assert.equal(groups.length,4);assert.equal(rows.length,14);assert.equal(ids.length,rows.length);assert.equal(new Set(ids).size,rows.length);
 assert.deepEqual([...ids].sort(),[...rows.map(c=>c.id)].sort());
 const html=ctx.homeGroupedActivities();for(const c of rows){assert.ok(html.includes('href="#/'+c.route+'" data-cta="'+c.id+'"'),c.id);}
 assert.match(ctx.learnerRecordScopePanel(),/JSONには含まれません/);
 assert.doesNotMatch(code,/persist\(|localStorage|sessionStorage/);
});
