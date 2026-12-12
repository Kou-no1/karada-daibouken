
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=fs.readFileSync(path.join(__dirname,'../../src/app.js'),'utf8');
function harness(){
 const lessons=app.slice(app.indexOf('const teachingLessons='),app.indexOf('observationTasks.mito='));
 const code=app.slice(app.indexOf('const teachStageResources='),app.indexOf('function teachPage(id,step)'));
 const h=vm.createContext({esc:String,A:(t,r)=>'<a href="#/'+r+'">'+t+'</a>',B:(t,a,v,c,attr='')=>'<button data-act="'+a+'" data-val="'+v+'" '+attr+'>'+t+'</button>',performance:{now:()=>100},main:{dataset:{route:'teach/food/0'}}});
 vm.runInContext(lessons+code,h);return h;
}
test('RC38 each of three lessons has five stages totaling 45 minutes and curated stage resources',()=>{
 const h=harness(),lessons=vm.runInContext('teachingLessons',h);
 assert.equal(lessons.length,3);
 for(const l of lessons){assert.equal(l.steps.length,5);assert.equal(l.steps.reduce((n,x)=>n+x[0],0),45);
 for(let i=0;i<5;i++){assert.equal(h.teachStageKey(l.id,i),'teach/'+l.id+'/'+i);assert.equal(h.teachResourceRoutes(l.id,i).length,2);assert.match(h.teachClockPanel(l,i),/自動で次に進みません/);assert.match(h.teachResourcePanel(l,i),/data-teach-origin=/);}}
 assert.equal(h.teachStageKey('food',5),null);assert.equal(h.teachStageKey('unknown',0),null);
});
test('RC38 clock uses elapsed time, bounds, pause/resume and reset; expiry never advances a slide',()=>{
 const h=harness();let s=h.teachClockFresh(5);
 assert.equal(h.teachClockText(h.teachClockRemaining(s,1000)),'05:00');
 s=h.teachClockTransition(s,'start',1000);assert.equal(h.teachClockRemaining(s,62000),239000);
 assert.equal(h.teachClockTransition(s,'start',62000),s);
 s=h.teachClockTransition(s,'pause',62000);assert.equal(h.teachClockRemaining(s,999999),239000);
 s=h.teachClockTransition(s,'start',1000000);assert.equal(h.teachClockRemaining(s,1239000),0);
 s=h.teachClockTransition(s,'pause',1239000);assert.equal(h.teachClockTransition(s,'start',1240000),s);
 s=h.teachClockTransition(s,'reset',1240000);assert.equal(s.remaining,300000);assert.equal(s.startedAt,null);
 assert.equal(h.main.dataset.route,'teach/food/0');
});
test('RC38 return routes are bounded and projection cannot open teacher-only links',()=>{
 const h=harness();
 assert.equal(h.teachAcceptResource('teach/food/2','detail-scan/villi','teach/food/2',true),false);
 assert.equal(h.teachAcceptResource('teach/food/2','detail-scan/villi','teach/food/2',false),true);
 assert.match(h.teachResourceReturn('detail-scan/villi'),/teach\/food\/2/);
 assert.equal(h.teachResourceReturn('home'),'');assert.equal(h.teachResourceReturn('detail-scan/villi'),'');
 assert.equal(h.teachAcceptResource('teach/food/2','cinema/heart','teach/food/2',false),false);
 assert.equal(h.teachAcceptResource('teach/food/2','detail-scan/villi','teach/food/0',false),false);
 assert.doesNotMatch(app.slice(app.indexOf('const teachStageResources='),app.indexOf('function teachPage(id,step)')),/persist\(|localStorage|sessionStorage/);
});
