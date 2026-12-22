// S02: the short trip shares organ IDs and explanations with the detailed journeys.
window.createVoyage = function({main, state, save, ruby, say, speak, warning}) {
  const items = ['パン','にく','やさい','赤血球'];
  const ink = ['#e79423','#d65355','#409650','#d03648'];
  const art = [
    '<path fill="#de852c" d="M9 29C-9 6 34-7 54 11Q66 20 55 30V53Q55 59 49 59H15Q9 59 9 53Z"/><path fill="#ffdfa0" d="M14 26C0 11 37 2 48 15Q56 21 49 27V52H14Z"/><path stroke="#e3ac58" stroke-width="4" d="M21 24h5m8 14h4m-16 5h3"/>',
    '<path fill="#963d43" d="M4 39Q6 20 35 12Q62 4 60 31Q57 47 28 56Q5 61 4 39"/><path fill="#fff1d7" d="M4 32Q9 12 40 7C62 4 69 29 43 41S0 50 4 32"/><path fill="#e76864" d="M10 32C19 14 51 3 54 21S4 51 10 32"/><ellipse cx="39" cy="23" rx="8" ry="6" fill="#ffdcca"/>',
    '<path fill="#f58c25" d="M7 57Q2 54 24 19Q34 8 47 24Q56 39 7 57"/><path fill="#338451" d="M37 19Q32-2 43 3L44 14Q55-5 60 6L50 18Q69 14 61 26L47 29Z"/><path stroke="#c66318" stroke-width="3" d="M20 27l7 5m-13 6 6 4m13-5 5 4"/>',
    '<ellipse cx="32" cy="35" rx="29" ry="20" fill="#af263e"/><ellipse cx="32" cy="30" rx="29" ry="19" fill="#fb5b62"/><ellipse cx="32" cy="29" rx="16" ry="9" fill="#ca3249"/><path stroke="white" stroke-width="3" fill="none" d="M12 24Q18 15 32 16"/>'
  ];
  const icon = k => '<svg viewBox="0 0 64 64" aria-hidden="true">'+art[k]+'</svg>';
  const foodNames = ['口','食道','胃','小腸','大腸','直腸','こう門'];
  const bloodNames = ['右心房','右心室','肺動脈','肺の毛細血管','肺静脈','左心房','左心室','大動脈','動脈','うでの毛細血管','静脈','大静脈','右心房'];
  const foodEvents = [
    ['かんで こなごな','するっと進む','どろどろに','糖が血液へ','水分を吸収','便がたまる','体の外へ！'],
    ['かんで 小さく','するっと進む','たんぱく質を分解','アミノ酸が血液へ','水分を吸収','便がたまる','体の外へ！'],
    ['かんで ばらばら','するっと進む','まぜまぜ','食物せんいは先へ','水分を吸収','便がたまる','体の外へ！']
  ];
  const bloodEvents = ['心臓に集合','肺へ送るよ','肺に向かう','酸素をもらう','心臓へもどる','左がわへ','全身へ送るよ','うでに行こう','筋肉の近くへ','酸素をわたす','心臓に向かう','もうすぐだ！','一周した！'];

  const labels = k => k===3 ? bloodNames : foodNames;
  const node = (k,i) => KD.journeys.find(j=>j.id===(k===3?'blood':'food')).nodes[k===3?(i+3)%12:i];
  const event = (k,i) => (k===3?bloodEvents:foodEvents[k])[i];
  const loaded = i => i>=3 && i<9;
  function atStop(id){
    const t=state().trip;
    return !!(id&&t&&atlasTour.partFor(node(t.kind,t.step).organId)===id);
  }
  const action = (a,t,c='') => '<button type="button" class="'+c+'" data-trip="'+a+'">'+t+'</button>';
  let hint=false;
  function sync(){
    const t=state().trip;
    voyageView.sync(t?.kind??-1,t?.step??-1,state().settings.reducedMotion);
  }
  function closeup(k,i){
    if(k===3)return '<div class="vt-cell">'+icon(3)+(loaded(i)?'<b class="'+(i===3?'vt-load':'')+'">O₂ ●●●●</b>':'<span class="vt-retain">O₂ ●●●○</span>')+(i===9?'<b class="vt-drop">一部 → 筋肉</b>':'')+'</div>';
    const pieces=[6,5,9,7,3,1,1][i];
    return '<svg aria-hidden="true" viewBox="0 0 120 70">'+
      (i===3?'<path d="M88 6V64" stroke="#dc5462" stroke-width="15" stroke-linecap="round"/>':'')+
      Array.from({length:pieces},(_,j)=>{
        const enters=i===3 && j<3;
        return '<circle class="'+(enters?'vt-enter':'')+'" cx="'+(enters?88:pieces===1?60:28+j%3*17)+'" cy="'+(17+Math.floor(j/3)*17+(enters?j*16:0)+(pieces===1?18:0))+'" r="'+(pieces===1?14:enters?4:i>=2?6:8)+'" fill="'+(enters?'#ffc84d':i>=4?'#98582e':ink[k])+'" stroke="white" stroke-width="1.5"/>';
      }).join('')+'</svg>';
  }
  function play(){
    const {trip,settings}=state(), k=trip?.kind??-1, i=trip?.step??0;
    const names=labels(k), end=i===names.length-1;
    let panel;
    if(k<0){
      panel=`<span class="vx-kicker">からだの中を旅しよう</span><h2>どれを たべる？</h2><div class="vt-food">${items.slice(0,3).map((t,j)=>action(j,icon(j)+t,'vt-pick')).join('')}</div>
        ${action(3,icon(3)+ruby('赤血球')+'で めぐる →','vt-blood')}`;
    }else{
      let choices='';
      if(!end){
        const wrong=(i+3)% (k===3?12:7);
        const options=[i+1,wrong];
        if((i+k)%2)options.reverse();
        choices='<p>つぎは どこ？</p><div class="vt-choices">'+options.map(j=>action('go'+j,ruby(names[j]),hint&&j===i+1?'vt-hint':'')).join('')+'</div>';
      }else{
        choices='<p class="vt-find">'+ruby(k===3?'肺で受け取った酸素を体に届け、血液は心臓にもどるよ。':'栄養を体に取り入れることが「吸収」。主に小腸で起こるよ。')+'</p>'+
          action('again','もう１回','vt-primary')+action('stop','おわる');
      }
      panel=`<div class="vt-progress">${items[k]==='赤血球'?ruby(items[k]):items[k]}のたび　${i+1} / ${names.length}</div>
      <h2 tabindex="-1">${ruby(names[i])}</h2><div class="vt-window">${closeup(k,i)}<strong>${ruby(event(k,i))}</strong></div>
      ${i===3&&k!==3?'<p class="vt-discovery">'+ruby('栄養を取りこむ「吸収」は、主に小腸で起きるよ。')+'</p>':''}
      ${hint?'<p class="vt-retry">↶ こっちかな？</p>':''}${choices}
      <div class="vt-tools">${!end?action('stop','えらびなおす'):''}${settings.audio?action('read','きく'):''}</div>
      <a class="vt-atlas" href="#/atlas-tour/${atlasTour.partFor(node(k,i).organId)}">${ruby('体')}を透かす</a>
      <details><summary>もっとしる</summary><p>${ruby(node(k,i).levels[settings.level-1])}</p>
      ${k===2?'<p>やさいの栄養も小腸で取りこむよ。残った食物せんいを追いかけよう。</p>':''}
      <a href="#/atlas/${node(k,i).organId}">カードをひらく →</a>
      <a href="#/journey/${k===3?'blood':'food'}">くわしい旅で道を組み立てる →</a></details>`;
    }
    return `<section class="vt" aria-label="からだの旅"><div class="vt-stage">${voyageView.markup()}</div><div class="vt-panel">${panel}</div></section>`;
  }
  function handle(key){
    const d=state(), current=d.trip;

    hint=false;
    if(key==='read'){speak(node(current.kind,current.step).levels[d.settings.level-1]);return;}
    if(key==='stop')delete d.trip;
    else if(key==='again')current.step=0;
    else if(current){
      if(key!=='go'+(current.step+1))hint=true;
      else{
        current.step++;
      }
    }else d.trip={kind:Number(key),step:0};
    const t=d.trip;
    if(!hint){
      if(t){
        const id=node(t.kind,t.step).organId;
        if(!d.viewedIds.includes(id))d.viewedIds.push(id);
      }
      save();
    }
    const box=main.querySelector('.vt');
    if(warning && !main.querySelector('.kd-record-warning'))box.insertAdjacentHTML('beforebegin',warning());
    const shell=document.createElement('template');
    shell.innerHTML=play();
    box.querySelector('.vt-panel').replaceWith(shell.content.querySelector('.vt-panel'));
    sync();

    const target=main.querySelector(hint?'.vt-hint':t?'.vt h2':'.vt-pick');
    target.focus({preventScroll:true});
    if(target.getBoundingClientRect().bottom>innerHeight)target.scrollIntoView({block:'center'});
    if(t)say(hint?'光る方をえらぼう':labels(t.kind)[t.step]+'、'+event(t.kind,t.step));
  }
  main.addEventListener('voyage-miss',()=>handle('miss'));
  main.addEventListener('click',e=>{
    const b=e.target.closest('.vt [data-trip]');
    if(b)handle(b.dataset.trip);
  });
  main.addEventListener('pointerdown',e=>{
    const b=e.target.closest('.vt-pick');
    if(!b||!e.isPrimary||e.button!==0)return;
    const svg=main.querySelector('.vt-map'), m=svg.getScreenCTM();
    const ring=svg.querySelector('.vt-beacon').getBoundingClientRect();
    const dest={x:ring.left+ring.width/2,y:ring.top+ring.height/2};
    b.setPointerCapture(e.pointerId);
    const dx=e.clientX,dy=e.clientY;
    let moved=false;
    b.onpointermove=p=>{
      if(p.pointerId!==e.pointerId)return;
      const x=p.clientX-dx,y=p.clientY-dy;
      if(Math.hypot(x,y)>8)moved=true;
      if(moved)b.style.transform='translate('+x+'px,'+y+'px)';
    };
    b.onpointerup=b.onpointercancel=p=>{
      b.style.transform='';
      b.onpointermove=b.onpointerup=b.onpointercancel=null;
      if(!moved||p.type==='pointercancel')return;
      const suppress=ev=>{if(ev.detail){ev.preventDefault();ev.stopPropagation();}};
      b.addEventListener('click',suppress,{once:true});
      setTimeout(()=>b.removeEventListener('click',suppress),0);
      if(Math.hypot(p.clientX-dest.x,p.clientY-dest.y)<Math.max(35,30*m.a))handle(b.dataset.trip);
      else say('口に運ぶか、タップしてね');
    };
  });
  return {play,sync,atStop};
};
