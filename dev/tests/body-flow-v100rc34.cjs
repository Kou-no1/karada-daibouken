
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),app=fs.readFileSync(path.join(root,'src/app.js'),'utf8'),D=require('../../src/content.js');
function harness(){
 const code=app.slice(app.indexOf('const bodyFlowRoutes='),app.indexOf('function deliveryPage(id)'));
 const h=vm.createContext({esc:String,rubyText:String,A:(t,r)=>'<a href="#/'+r+'">'+t+'</a>',B:(t,a,v,c,attr='')=>'<button data-act="'+a+'" data-val="'+v+'" '+attr+'>'+t+'</button>',section:(a,b,c)=>'<h1>'+b+'</h1><p>'+c+'</p>',sourceLinks:ids=>ids.join(','),render:()=>{},main:{dataset:{route:'body-flow'},querySelector:()=>null}});
 vm.runInContext(code,h);return h;
}
test('RC34 has three traceable paths, correct bounded steps, existing organ IDs and assets',()=>{
 const h=harness(),routes=vm.runInContext('bodyFlowRoutes',h),s=vm.runInContext('bodyFlowFresh()',h);
 assert.equal(routes.oxygen.steps.length,5);assert.equal(routes.glucose.steps.length,5);assert.equal(routes.carbon.steps.length,3);
 for(const r of Object.values(routes))for(const st of r.steps){assert.ok(D.organs.some(o=>o.id===st[1]),st[1]);assert.ok(fs.existsSync(path.join(root,st[2])),st[2]);}
 assert.equal(h.bodyFlowStep(s,'oxygen',-1),false);assert.equal(h.bodyFlowStep(s,'oxygen',2),false);assert.equal(h.bodyFlowStep(s,'unknown',1),false);
 for(let n=0;n<4;n++)assert.equal(h.bodyFlowStep(s,'oxygen',1),true);
 assert.equal(s.glucose,0);assert.equal(h.bodyFlowArrived(s,'oxygen'),true);assert.equal(h.bodyFlowJoined(s),false);
 assert.equal(h.bodyFlowStep(s,'oxygen',1),false);assert.equal(h.bodyFlowStep(s,'carbon',1),false);assert.equal(h.bodyFlowChoose(s,0,1),false);
 for(let n=0;n<4;n++)assert.equal(h.bodyFlowStep(s,'glucose',1),true);
 assert.equal(h.bodyFlowJoined(s),true);
 assert.equal(h.bodyFlowStep(s,'carbon',1),true);assert.equal(h.bodyFlowStep(s,'carbon',1),true);
 assert.equal(h.bodyFlowStep(s,'carbon',1),false);
 for(let i=0;i<3;i++)assert.equal(h.bodyFlowChoose(s,i,[1,2,0][i]),true);
 assert.equal(h.bodyFlowStep(s,'oxygen',-1),true);assert.equal(h.bodyFlowJoined(s),false);assert.equal(s.carbon,0);assert.equal(JSON.stringify(s.answers),'[null,null,null]');
});
test('RC34 UI reveals return path and quiz only after both independent traces; wrong answer retry and reset are local',()=>{
 const h=harness();
 assert.doesNotMatch(h.bodyFlowPage(),/data-flow-lane="carbon"/);assert.doesNotMatch(h.bodyFlowPage(),/data-act="body-flow-quiz"/);
 for(const id of ['oxygen','glucose'])for(let i=0;i<4;i++)h.bodyFlowAction('body-flow-step',id+'|1');
 assert.match(h.bodyFlowPage(),/data-flow-lane="carbon"/);
 assert.match(h.bodyFlowPage(),/両方の道をたどれたね/);
 h.bodyFlowAction('body-flow-quiz','0|0');assert.match(h.bodyFlowPage(),/もう一度考えよう/);
 h.bodyFlowAction('body-flow-quiz','0|1');h.bodyFlowAction('body-flow-quiz','1|2');h.bodyFlowAction('body-flow-quiz','2|0');
 assert.match(h.bodyFlowPage(),/正解 3 \/ 3/);
 const before=h.bodyFlowPage();h.bodyFlowAction('body-flow-step','oxygen|01');h.bodyFlowAction('body-flow-quiz','0|3');assert.equal(h.bodyFlowPage(),before);
 h.main.dataset.route='home';h.bodyFlowAction('body-flow-reset','');assert.equal(h.bodyFlowPage(),before);
 h.main.dataset.route='body-flow';h.bodyFlowAction('body-flow-reset','');assert.doesNotMatch(h.bodyFlowPage(),/data-flow-lane="carbon"/);
 const code=app.slice(app.indexOf('const bodyFlowRoutes='),app.indexOf('function deliveryPage(id)'));
 assert.doesNotMatch(code,/persist\(|localStorage|sessionStorage/);
});
