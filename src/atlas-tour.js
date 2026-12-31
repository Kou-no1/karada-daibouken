window.atlasTour=(()=>{
 const blood=['heart','vessels'],air=['lungs','airway','diaphragm'],digest=['mouth','gullet','stomach','small','large'],urine=['kidney','bladder'];
 const cat={
 all:['全身','気になるところをタッチしよう。',[0,384,0],804,[]],
 brain:['脳','脳から神経へ合図を送るよ。手までの道は「神経」で見よう。',[0,43,0],122,['brain','nerves']],
 nerves:['神経','脳からせきずいを通り、うでへ合図を送るよ。',[0,211,0],454,['brain','nerves']],
 eye:['目','目で受けた光の情報を、視神経が脳に伝えるよ。',[0,49,14],121,['eye','brain']],
 ear:['耳','音の振動が内耳に届き、神経の信号になって脳に伝わるよ。',[0,54,0],112,['ear','brain']],
 nose:['鼻','においを感じる細胞が、脳へ信号を送るよ。',[0,61,24],84,['nose','brain']],
 tongue:['舌','舌で感じた味の情報が、神経を通って脳に届くよ。',[0,73,24],90,['tongue','mouth','brain']],
 pituitary:['脳下垂体','脳の下から、成長に関わるホルモンなどを血液中に出すよ。',[0,57,6],101,['pituitary']],
 thyroid:['甲状腺','のどの前で、体の活動を調節するホルモンを出すよ。',[0,115,8],95,['thyroid','airway']],
 lungs:['肺','息を吸うと横隔膜が下がり、肺がふくらむよ。',[0,188,0],197,air],
 airway:['気管・気管支','空気は気管から左右の気管支に分かれるよ。',[0,150,0],232,air],
 diaphragm:['横隔膜','息をはくと横隔膜がゆるみ、上にもどるよ。',[0,195,0],206,air],
 heart:['心臓','右側から肺へ、左側から全身へ血液を送るよ。血管を選ぶと一周を見られるよ。',[6,201,21],124,blood],
 vessels:['血管','肺で酸素を受け取り、うでの筋肉に届けるよ。',[18,186,0],258,blood],
 mouth:['口','かんだ食べ物を、のどの奥へ送るよ。',[0,85,14],96,['mouth','gullet']],
 gullet:['食道','食べ物は気管の後ろにある食道を進むよ。',[0,151,0],218,['mouth','gullet','stomach']],
 stomach:['胃','胃のかべが動き、食べ物と胃液を混ぜるよ。',[22,252,12],105,['gullet','stomach','small']],
 small:['小腸','細かくなった養分と水分を、かべから吸収するよ。',[0,311,9],156,['small','stomach']],
 large:['大腸','残った水分などを吸収するよ。',[0,333,9],166,['large','small']],
 liver:['肝臓','小腸から運ばれた養分の一部をたくわえるよ。胆汁も作るよ。',[0,255,5],168,['liver','bile','small']],
 bile:['胆のう','胆汁を小腸へ送り、脂肪の消化を助けるよ。',[-15,266,8],103,['bile','small']],
 pancreas:['すい臓','胃の後ろから小腸へ、消化を助けるすい液を送るよ。',[0,270,0],125,['pancreas','small']],
 kidney:['腎臓','背中側にある左右の腎臓で血液をこし、尿を作るよ。',[0,277,-15],164,urine],
 bladder:['ぼうこう','尿管を通ってきた尿を、ぼうこうにためるよ。',[0,328,0],197,urine],
 adrenal:['副腎','腎臓の上で、体のはたらきを調節するホルモンを出すよ。',[0,259,-20],157,['adrenal','kidney']],
 bones:['骨','胸の骨が、心臓や肺を囲んで守っているよ。',[0,186,0],232,['bones']],
 muscle:['筋肉','筋肉は縮むと短く、太くなるよ。',[101,221,0],200,['muscle','bones']]
 };
 const names=['消化管','血管'];
 const parts=[['口','食道','胃','小腸','大腸','直腸・こう門'],['右心房・右心室','肺動脈','肺の毛細血管','肺静脈','左心房・左心室','大動脈・動脈','筋肉の毛細血管','静脈・大静脈']];
 const btn=(key,t)=>'<button type="button" data-at="'+key+'">'+t+'</button>';
 const list=(keys,pre)=>keys.map((k,i)=>btn(pre+(pre==='organ-'?k:i),pre==='organ-'?cat[k][0]:k)).join('');
 const markup=()=>`<section class="at" aria-label="からだの透視模型">
 <div class="at-tabs">${btn('whole','全身透視')}${btn('gut','消化管の中')}${btn('blood','血管の中')}<a href="#/home">旅で遊ぶ</a></div>
 <div class="at-grid"><div class="at-view">
 <div class="at-stage"><canvas tabindex="0" aria-label="指で回せる立体模型"></canvas><svg class="at-labels" aria-hidden="true"></svg>
 <span class="at-badge">立体模型</span><span class="at-way"></span><div class="at-loading">模型を準備中…</div>
 <div class="at-key"></div><button type="button" data-at="locator" hidden></button></div>
 <div class="at-zoom">${btn('minus','−')}<span aria-live="polite">100%</span>${btn('plus','＋')}${btn('fit','全体')}${btn('detail','高精細')}</div>
 <div class="at-camera">${btn('left','↶')}${btn('reset','正面')}${btn('back','背中')}${btn('right','↷')}${btn('side','横')}</div>
 <div class="at-layer"><label>体の透け方<input aria-label="体の透け方" type="range" min="0" max="100" value="50"></label>${btn('isolate','周りをかくす')}</div>
 </div>
 <div class="at-panel"><div class="at-lead"><h2></h2><p></p></div>
 <div class="at-gases" hidden><span>●</span> O₂ 酸素　<span>◆</span> CO₂ 二酸化炭素</div>
 <div class="at-limbs" role="group" aria-label="筋肉の模型" hidden>${btn('arm','うで')}${btn('leg','あし')}</div>
 <div class="at-play">${btn('play','▶ 動かす')}<input aria-label="動きを進める" type="range" min="0" max="1000" value="0"><output></output></div>
 <div class="at-motion-note" hidden></div>
 <div class="at-muscle-info" hidden>
 <p><strong><ruby>上腕二頭筋<rt>じょうわんにとうきん</rt></ruby>（内側）</strong> <span data-muscle="biceps"></span></p>
 <p><strong><ruby>上腕三頭筋<rt>じょうわんさんとうきん</rt></ruby>（外側）</strong> <span data-muscle="triceps"></span></p>
 <p><span class="at-joint">ひじ</span>の角度を変えて、<ruby>腱<rt>けん</rt></ruby>と骨のつながりを見よう。</p>
 <p>筋肉の変化は、分かりやすいように大きくしています</p>
 <div class="at-arm-controls">${btn('compare','のばしたときの形とくらべる')}${btn('bone-only','骨だけ')}</div>
 <p class="at-reference-key" hidden>水色の太い線：0°の筋肉の輪郭</p>
 <p class="at-arm-credit">BodyParts3D, © The Database Center for Life Science licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC Attribution 4.0 International</a> · <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noopener">公式利用条件</a> · <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noopener">公式配布</a>（形状を加工・変形）</p></div>
 <div class="at-layers">${btn('layer-all','すべて')}${btn('layer-stomach','消化')}${btn('layer-lungs','呼吸')}${btn('layer-heart','血液')}${btn('layer-kidney','尿')}${btn('layer-bones','骨')}${btn('layer-nerves','神経')}</div>
 <div class="at-organs">${list(Object.keys(cat).slice(1),'organ-')}</div>
 <div class="at-stops"></div>
 <div class="at-detail"></div>
 <p class="at-foot">位置・形・速さを簡略化した学習模型</p></div></div></section>`;
 let clear;
 function sync(reduced=false,initial,ruby=t=>t,returnToTrip=false){
  clear?.();clear=null;
  const host=document.querySelector('.at');if(!host)return;
  const q=s=>host.querySelector(s),canvas=q('canvas'),buttons=key=>q('[data-at="'+key+'"]');
  q('.at-tabs a').textContent=returnToTrip?'旅にもどる':'旅で遊ぶ';
  // Extend the shared reader only for atlas-specific words and verb forms.
  const readings={
   '大動脈':'だいどうみゃく','大静脈':'だいじょうみゃく','鼻':'はな','音':'おと','伝':'つた',
   '感':'かん','前':'まえ','出':'だ','通って':'とおって','分かれる':'わかれる',
   '中':'なか','下から':'したから','上':'うえ','道':'みち','手':'て',
   '側':'がわ','すい臓':'すいぞう','すい液':'すいえき','受けた':'うけた','多い':'おおい',
   '少ない':'すくない','毛細血管':'もうさいけっかん','脳下垂体':'のうかすいたい','甲状腺':'こうじょうせん','副腎':'ふくじん',
   '動脈':'どうみゃく','静脈':'じょうみゃく','気管支':'きかんし','横隔膜':'おうかくまく','神経':'しんけい',
   '全身':'ぜんしん','血管':'けっかん','血液':'けつえき','目':'め','耳':'みみ',
   '舌':'した','骨':'ほね','筋肉':'きんにく','養分':'ようぶん','水分':'すいぶん',
   '胆汁':'たんじゅう','尿管':'にょうかん','二酸化炭素':'にさんかたんそ','酸素':'さんそ','視神経':'ししんけい',
   '内耳':'ないじ','食べ物':'たべもの','肺動脈':'はいどうみゃく','肺静脈':'はいじょうみゃく','右側':'みぎがわ',
   '左側':'ひだりがわ','左右':'さゆう','気になる':'きになる','合図':'あいず','情報':'じょうほう',
   '振動':'しんどう','信号':'しんごう','活動':'かつどう','調節':'ちょうせつ','成長':'せいちょう',
   '関わる':'かかわる','空気':'くうき','胃液':'いえき','一部':'いちぶ','尿':'にょう',
   '光':'ひかり','味':'あじ','背中':'せなか','胸':'むね','残':'のこ',
   '通り':'とおり','受け取':'うけと','送':'おく','届':'とど','進':'すす',
   '作':'つく','囲':'かこ','守':'まも','見':'み','縮':'ちぢ',
   '短':'みじか','太':'ふと','細かく':'こまかく','上が':'あが','下が':'さが',
   '動く':'うごく','動き':'うごき','少なく':'すくなく','後ろ':'うしろ','奥':'おく',
   '運ば':'はこば','混':'ま','向か':'むか','助け':'たすけ','吸う':'すう',
   '息':'いき','便':'べん','外':'そと','選':'えら','食道':'しょくどう',
   '血液中':'けつえきちゅう','出る':'でる','だ液':'だえき'
  };
  const terms=new RegExp('('+Object.keys(readings).sort((a,b)=>b.length-a.length).join('|')+')','g');
  const annotate=ruby('体')!=='体';
  const read=t=>!annotate?ruby(t):t.split(terms).map(x=>Object.hasOwn(readings,x)?'<ruby>'+x+'<rt>'+readings[x]+'</rt></ruby>':ruby(x)).join('');
  function annotateButtons(area){
   q(area).querySelectorAll('button').forEach(b=>{b.innerHTML='<span>'+read(b.textContent)+'</span>'});
  }
  annotateButtons('.at-organs');
  const factors=[.6,.8,1,1.25,1.5,2,2.5,3,4,5];
  const st={cat,hd:true,id:'all',skin:.5,yaw:0,pitch:0,zoom:1,layer:'all',isolate:false,blood:false,overview:false,inside:false,t:0,seconds:0,angle:0,direction:1,allMotion:false,compare:false,boneOnly:false};
  let api,dead=false,playing=false,frame=0,prev=0;
  const manual=()=>reduced||matchMedia('(prefers-reduced-motion:reduce)').matches;
  const range=q('.at-play input'),skin=q('.at-layer input');
  const sector=()=>api?.sections[+st.blood].findIndex(([,a,b])=>st.t>=a&&st.t<=b)??0;
  const stop=()=>{playing=false;cancelAnimationFrame(frame);buttons('play').textContent=manual()?'コマ送り':'▶ 動かす'};
  function labels(inset){
   const svg=q('.at-labels');
   if(st.inside&&inset){
    const {W,H,top,x,y,angle,tail}=inset;
    if(!svg.querySelector('.at-map')){
     svg.innerHTML=`<svg class="at-map" x="8" overflow="hidden">
      <rect x="1" y="1" rx="4" fill="none" stroke="#a2f1ea" stroke-width="2" stroke-opacity=".9"/>
      <g stroke-linejoin="round" stroke-linecap="round" fill="none">
       <polyline stroke="#352416" stroke-width="7"/><polyline stroke="#ffca39" stroke-width="4"/>
      </g>
      <g class="at-point">
       <circle r="11" fill="#ffcb30" stroke="#182133" stroke-width="2"/>
       <circle r="9" fill="none" stroke="white" stroke-width="1.6"/>
       <path d="M-5 -6 L7 0 L-5 6 L-2 0Z" fill="#19263b"/>
      </g></svg>`;
    }
    const map=svg.firstChild,box=map.querySelector('rect');
    map.setAttribute('width',W);map.setAttribute('height',H);map.setAttribute('y',top);
    box.setAttribute('width',W-2);box.setAttribute('height',H-2);
    map.querySelectorAll('polyline').forEach(line=>line.setAttribute('points',tail));
    map.querySelector('.at-point').setAttribute('transform',`translate(${x} ${y}) rotate(${angle})`);
    return;
   }
   if(!st.inside&&st.id==='muscle'){
    const names=st.leg?[['うら','back'],['まえ','front']]:[['二頭筋','biceps'],['三頭筋','triceps']];
    const points=!st.boneOnly&&api.limbLabels(st.leg);
    if(!points){svg.innerHTML='';return}
    const W=canvas.clientWidth,H=canvas.clientHeight;
    svg.innerHTML=names.filter(([,kind])=>points[kind]).map(([name,kind])=>[name,...points[kind]]).sort((a,b)=>a[1]-b[1]).map(([name,x,y],i)=>{
      const side=Object.keys(points).length===1?(x<W/2?-1:1):i===0?-1:1;
      if(x<0||x>W||y<0||y>H)return '';
      const tx=side<0?8:W-8,ty=Math.max(45,Math.min(H-20,y+(side<0?-22:22)));
      return '<path d="M'+x+' '+y+'L'+(side<0?tx+48:tx-48)+' '+ty+'" stroke="#d4edf5"/><circle cx="'+x+'" cy="'+y+'" r="3" fill="#ffdf8e"/><text x="'+tx+'" y="'+(ty+4)+'" font-size="13" font-weight="700" fill="white" text-anchor="'+(side<0?'start':'end')+'">'+name+'</text>';
    }).join('');
    return;
   }
   if(st.inside||st.id!=='all'||st.layer!=='all'){svg.innerHTML='';return}
   const W=canvas.clientWidth,H=canvas.clientHeight,back=Math.cos(st.yaw)<0;
   const front=[['脳',0,38,20,-1],['気管',0,129,8,-1],['肺',44,177,27,1],['心臓',8,205,40,1],['肝臓',-34,242,32,-1],['胃',34,250,27,1],['大腸',-45,304,11,-1],['小腸',17,321,18,1],['ぼうこう',0,369,21,-1]];
   const rear=[['脳',0,42,-25,1],['背骨',0,144,-20,-1],['肺',-35,181,-28,1],['腎臓',37,257,-30,-1],['尿管',-20,324,-14,1]];
   let html='';
   for(const side of [-1,1]){
    let low=45;
    const tags=(back?rear:front).filter(a=>a[4]===side).map(([tag,x,y,z])=>[tag,...api.project([x,y,z])]).sort((a,b)=>a[2]-b[2]);
    for(const [name,x,y] of tags){
     if(y<9||y>H-8||x<5||x>W-5)continue;
     const tx=side<0?10:W-10,ty=Math.max(low,y),end=tx-side*(name.length*13+5);
     if(ty>H-25||Math.abs(end-x)<10)continue;
     low=ty+26;
     html+='<path d="M'+x+' '+y+'L'+end+' '+ty+'" stroke="#bde9f7" stroke-opacity=".68"/><circle cx="'+x+'" cy="'+y+'" r="2.4" fill="#ffdf8e"/><text x="'+tx+'" y="'+(ty+4)+'" font-weight="700" fill="#f0fcff" font-size="13" text-anchor="'+(side<0?'start':'end')+'">'+name+'</text>';
    }
   }
   svg.innerHTML=html;
  }
  // Coalesce input bursts. Return to the requested resolution when motion settles.
  let paintFrame=0,stillTimer=0,previousDraw=0,previousSection='',shade;
  function flush(){
   paintFrame=0;
   if(dead||!api)return;
   const now=performance.now();
   st.moving=playing||now-previousDraw<180;
   previousDraw=now;
   const section=st.inside?Number(st.blood)+'-'+sector():'';
   if(!section||manual())shade?.cancel();
   else if(previousSection&&previousSection!==section){
    shade?.cancel();
    shade=canvas.animate([{filter:'brightness(.40)'},{filter:'brightness(.72)'},{filter:'brightness(1)'}],{duration:300,easing:'ease-out'});
   }
   previousSection=section;
   labels(api.draw(st));
   clearTimeout(stillTimer);
   if(st.moving)stillTimer=setTimeout(()=>{if(!dead&&!playing)paint()},230);
  }
  function paint(){
    if(dead||!api)return;
    if(!paintFrame)paintFrame=requestAnimationFrame(flush);
    const arm=!st.inside&&st.id==='muscle';
    range.value=arm?Math.round(st.angle):Math.round(st.t*1000);
    if(arm)range.setAttribute('aria-valuetext',Math.round(st.angle)+'度');
    if(arm){
     const flex=st.direction>=0;
     const active=playing&&st.angle>0&&st.angle<130;
     const status=st.angle===0?'のばした位置':'曲げた位置';
     q('[data-muscle=biceps]').innerHTML=read(!playing?'曲げるほど、短く太くなる':!active?status:flex?'曲げるとき、ちぢむ':'のばすとき、ゆるむ');
     q('[data-muscle=triceps]').innerHTML=read(!playing?'曲げるほど、長く細くなる':!active?status:flex?'曲げるとき、ゆるむ':'のばすとき、ちぢむ');
    }
    let caption='';
    if(st.inside){
     const i=Math.max(0,sector());
     const here=parts[+st.blood][i];
     q('.at-way').textContent=here;
     if(q('.at-lead h2').dataset.stop!==here){
      q('.at-lead h2').dataset.stop=here;
      q('.at-lead h2').innerHTML=read(here);
      const notes=st.blood?['右心室から肺に向かうよ。','心臓から肺へ血液が進むよ。','肺から酸素を受け取り、二酸化炭素を肺にわたすよ。','酸素の多い血液が心臓へもどるよ。','左心室から全身へ送り出すよ。','うでの筋肉に向かって進むよ。','酸素の一部を筋肉にわたし、二酸化炭素を受け取るよ。','酸素が少なくなった血液が右心房へもどるよ。']:['かんだ食べ物が、だ液と混ざるよ。','食道のかべが食べ物を胃に送るよ。','食べ物が胃液と混ざるよ。','細かくなった養分と水分を、かべから吸収するよ。','残った水分などを吸収するよ。','便は直腸にたまり、こう門から外へ出るよ。'];
      q('.at-lead p').innerHTML=read(notes[i]);
      q('.at-stops').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
     }
     caption=(i+1)+' / '+parts[+st.blood].length;
    }else{
     q('.at-way').textContent=Math.cos(st.yaw)<-.55?'背面':Math.cos(st.yaw)>.55?'正面':arm?'横':'側面';
     caption=arm?Math.round(st.angle)+'°':st.id==='all'?(st.allMotion?(st.t<.5?'息を吸う':'息をはく'):'停止中'):air.includes(st.id)?(st.t<=.5?'吸う':'はく'):Math.round(st.t*100)+'%';
    }
    q('output').textContent=caption;
  }
  function tick(now){
    if(!playing||dead)return;
    if(manual()){stop();paint();return}
    const elapsed=Math.max(0,now-prev),dt=clamp(elapsed,0,150);prev=now;
    if(!st.inside&&st.id==='all'){
     st.seconds+=dt/1000;st.t=(st.seconds/3.4)%1;paint();frame=requestAnimationFrame(tick);return;
    }
    if(!st.inside&&st.id==='muscle'){
     st.angle+=st.direction*dt*130/2600;
     if(st.angle>=130){st.angle=130;st.direction=-1}
     else if(st.angle<=0){st.angle=0;st.direction=1}
     paint();frame=requestAnimationFrame(tick);return;
    }
    const duration=st.inside?26500:air.includes(st.id)?5600:7500;
    st.seconds+=elapsed/1000;
    st.t=clamp(st.t+clamp(elapsed,0,350)/duration,0,1);prev=now;
    paint();if(st.t>=1)stop();else frame=requestAnimationFrame(tick);
  }
  function play(){
    if(playing){stop();paint();return}
    if(!st.inside&&st.id==='all'){
     st.allMotion=true;st.layer='all';
     if(manual()){st.seconds+=.2125;st.t=(st.seconds/3.4)%1;stop();ui();return}
     ui();
    }else if(!st.inside&&st.id==='muscle'){
     if(st.angle>=130)st.direction=-1;
     if(st.angle<=0)st.direction=1;
     if(manual()){
      st.angle=clamp(st.angle+st.direction*10,0,130);paint();return;
     }
    }else if(st.t>=.999){st.t=0;st.seconds=0}
    if(manual()){st.seconds+=.085;st.t=Math.min(1,st.t+.05);paint();return}
    prev=performance.now();playing=true;buttons('play').textContent='Ⅱ とめる';frame=requestAnimationFrame(tick);
  }
  function ui(){
   const id=st.id,whole=id==='all',inside=st.inside;
   q('.at-badge').textContent=inside?names[+st.blood]+'の中':cat[id][0]+'  ·  3D';
   delete q('.at-lead h2').dataset.stop;
   q('.at-lead h2').innerHTML=read(cat[id][0]);
   q('.at-lead p').innerHTML=read(cat[id][1]);
   q('.at-gases').hidden=!(inside&&st.blood);
   q('.at-organs').hidden=inside;
   q('.at-layers').hidden=!whole||inside;
   q('.at-camera').hidden=q('.at-layer').hidden=inside;
   const arm=!inside&&id==='muscle',all=!inside&&whole;
   q('.at-play').hidden=!inside&&id==='bones';
   q('.at-motion-note').hidden=!(arm||all);
   q('.at-motion-note').textContent=arm?'骨・筋肉・腱のつながりを簡略化した模型です。皮膚・血管・神経は省略しています。':'呼吸・拍動・血液の流れを同時に観察。速さは模式（呼吸1回に拍動4回）です。';
   q('.at-muscle-info').hidden=q('.at-limbs').hidden=!arm;
   if(arm){
    const [flexor,extensor]=host.querySelectorAll('.at-muscle-info strong');
    flexor.innerHTML=st.leg?'ハムストリングス（うら）':'<ruby>上腕二頭筋<rt>じょうわんにとうきん</rt></ruby>（内側）';
    extensor.innerHTML=st.leg?'<ruby>大腿四頭筋<rt>だいたいしとうきん</rt></ruby>（まえ）':'<ruby>上腕三頭筋<rt>じょうわんさんとうきん</rt></ruby>（外側）';
    q('.at-joint').textContent=st.leg?'ひざ':'ひじ';
    q('.at-reference-key').textContent=st.leg?'水色の線は、0°のときの筋肉のふくらみです。':'水色の太い線：0°の筋肉の輪郭';
   }
   buttons('side').hidden=!arm;
   q('.at-reference-key').hidden=!arm||!st.compare||st.boneOnly;
   buttons('compare').disabled=st.boneOnly;
   range.hidden=all;range.max=arm?130:1000;range.step=1;
   range.setAttribute('aria-label',arm?(st.leg?'ひざ':'ひじ')+'の角度（度）':'動きを進める');
   range.setAttribute('aria-valuetext',arm?Math.round(st.angle)+'度':Math.round(st.t*100)+'%');
   if(arm)q('.at-layer').hidden=true;
   buttons('locator').hidden=!inside;
   buttons('locator').textContent=st.overview?'左下を拡大':'左下を全体図に';
   q('.at-key').textContent=!inside&&whole?'指でまわす  ·  タッチで拡大':'';
   q('.at-stops').hidden=!inside;
   q('.at-stops').innerHTML=inside?list(parts[+st.blood],'stop-'):'';
   if(inside)annotateButtons('.at-stops');
   q('.at-detail').innerHTML=inside?btn('whole','全身にもどる'):'';
   if(!inside&&!whole){
    q('.at-detail').innerHTML=btn('whole','全身にもどる')+(digest.includes(id)?btn('gut','ここから中へ'):blood.includes(id)?btn('blood','血管の中へ'):'');
   }
   q('.at-zoom span').textContent=Math.round(st.zoom*100)+'%';
   buttons('plus').disabled=st.zoom>=factors.at(-1);
   buttons('minus').disabled=st.zoom<=factors[0];
   buttons('detail').textContent=st.hd?'高精細':'軽量';
   buttons('isolate').hidden=whole;
   buttons('isolate').textContent=st.isolate?'周りを出す':'周りをかくす';
   host.querySelectorAll('button[data-at]').forEach(b=>b.setAttribute('aria-pressed',inside?b.dataset.at===(st.blood?'blood':'gut'):['organ-'+id,'layer-'+st.layer,...(whole?['whole']:[])].includes(b.dataset.at)));
   const hint=inside&&st.blood?'粒は気体の受け渡しを示す記号。血管や赤血球は拡大しています。':inside?'内側の模式図。管の太さや曲がり方は実際と異なります。':'位置や形を簡略化した学習模型。';
   q('.at-foot').textContent=hint+'速さは目安です。青は見分けるための色。本当の血液は、酸素が少ないと暗い赤です。';
   buttons('arm').setAttribute('aria-pressed',!st.leg);
   buttons('leg').setAttribute('aria-pressed',!!st.leg);
   buttons('locator').removeAttribute('aria-pressed');
   buttons('detail').setAttribute('aria-pressed',st.hd);
   buttons('compare').setAttribute('aria-pressed',st.compare);
   buttons('bone-only').setAttribute('aria-pressed',st.boneOnly);
   paint();
  }
  let selection=0;
  function select(id,leg=false){
   const ticket=++selection;
   const loading=q('.at-loading');
   loading.hidden=id!=='muscle';
   if(id==='muscle'){
    loading.textContent=(leg?'あし':'うで')+'の模型を準備中…';
    api.prepareLimb(leg).then(()=>{
     if(dead||ticket!==selection||st.inside)return;
     loading.hidden=true;paint();
    }).catch(()=>{if(!dead&&ticket===selection&&!st.inside)fail()});
   }
   stop();Object.assign(st,{inside:false,id,leg,t:0,seconds:0,angle:0,direction:1,allMotion:false,zoom:1,layer:'all',isolate:false,pitch:0,yaw:['adrenal','kidney','pancreas'].includes(id)?pi:id==='muscle'?pi/2:0,compare:false,boneOnly:false});
   ui();
   if(!manual()&&!['muscle','all'].includes(id)&&!q('.at-play').hidden)play();
  }
  function act(key){
   if(!api)return;
   if(key==='arm'||key==='leg'){select('muscle',key==='leg');return}
   if(key.startsWith('organ-')){select(key.slice(6));if(innerWidth<=760)host.scrollIntoView({block:'start'});return}
   if(key.startsWith('layer-')){stop();st.allMotion=false;st.layer=key.slice(6);}
   if(key==='whole'){select('all');return}
   if(key==='gut'||key==='blood'){
     selection++;q('.at-loading').hidden=true;
     if(innerWidth<=760)host.scrollIntoView({block:'start'});
     stop();st.inside=true;st.overview=false;st.zoom=1;st.blood=key==='blood';st.yaw=0;
     const i=st.blood?0:Math.max(0,digest.indexOf(st.id));
     st.t=api.sections[+st.blood][i][1]+.0001;ui();if(!manual())play();return;
   }
   if(key.startsWith('stop-')){stop();st.t=api.sections[+st.blood][+key.slice(5)][1]+.0001;paint();return}
   if(key==='locator'){st.overview=!st.overview;ui();return}
   if(key==='play'){play();return}
   if(key==='reset'||key==='back'||key==='side'){st.yaw=key==='side'?pi/2:key==='reset'?(st.id==='muscle'?.5:0):pi;st.pitch=0;st.zoom=1}
   if(key==='compare')st.compare=!st.compare;
   if(key==='bone-only')st.boneOnly=!st.boneOnly;
   if(key==='left'||key==='right')st.yaw+=key==='left'?-.55:.55;
   if(key==='plus'||key==='minus')st.zoom=factors[clamp(factors.indexOf(st.zoom)+(key==='plus'?1:-1),0,factors.length-1)];
   if(key==='fit')st.zoom=1;
   if(key==='detail')st.hd=!st.hd;
   if(key==='isolate')st.isolate=!st.isolate;
   ui();
  }
  const pi=Math.PI,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  buttons('plus').setAttribute('aria-label','拡大');
  buttons('minus').setAttribute('aria-label','縮小');
  buttons('fit').setAttribute('aria-label','倍率を100%に戻す');
  buttons('detail').title='描画品質を切り替える';
  host.onkeydown=e=>{
   if(e.target.matches('input')||e.ctrlKey||e.metaKey||e.altKey)return;
   if(['+','=','-'].includes(e.key)){e.preventDefault();act(e.key==='-'?'minus':'plus')}
  };
  buttons('left').ariaLabel='左に回す';buttons('right').ariaLabel='右に回す';
  host.onclick=e=>{const b=e.target.closest('[data-at]');if(b)act(b.dataset.at)};
  range.oninput=()=>{
   stop();
   if(!st.inside&&st.id==='muscle'){
    const next=+range.value;st.direction=next>=st.angle?1:-1;st.angle=next;
    range.setAttribute('aria-valuetext',next+'度');
   }else{
    st.t=+range.value/1000;
    if(!st.inside&&st.id==='all'){st.allMotion=true;st.seconds=st.t*3.4}
    else st.seconds=st.t*7.5;
   }
   paint();
  };
  skin.oninput=()=>{st.skin=(100-skin.value)/100;paint()};
  canvas.onpointerdown=e=>{
    if(!api||!e.isPrimary)return;
    const {clientX:x,clientY:y}=e,a=st.yaw,b=st.pitch;
    canvas.setPointerCapture(e.pointerId);
    canvas.onpointermove=p=>{
      st.yaw=a+(p.clientX-x)*.013;
      if(st.inside)st.yaw=clamp(st.yaw,-1,1);
      st.pitch=clamp(b+(p.clientY-y)*.008,-.85,.85);paint();
    };
    canvas.onpointerup=p=>{
      if(Math.hypot(x-p.clientX,y-p.clientY)<6&&!st.inside){
        const r=canvas.getBoundingClientRect(),id=api.pick((x-r.x)/r.width,(y-r.y)/r.height);
        if(cat[id])select(id);
      }
    };
    canvas.onlostpointercapture=()=>canvas.onpointermove=null;
  };
  const observer=new ResizeObserver(paint);observer.observe(canvas);
  const fail=()=>{if(dead)return;stop();q('.at-loading').hidden=false;q('.at-loading').innerHTML='<p>3Dを表示できません。平面図で旅を続けられます。</p><a href="#/home">2Dの旅へ →</a>'};
  clear=()=>{shade?.cancel();dead=true;stop();cancelAnimationFrame(paintFrame);clearTimeout(stillTimer);observer.disconnect();api?.dispose()};
  (window.loadAtlas?window.loadAtlas():import('./three/atlas-lab.js')).then(mod=>{
   if(dead)return;api=mod.mountAtlas(canvas,fail);stop();q('.at-loading').hidden=true;if(initial&&Object.hasOwn(cat,initial))select(initial);else ui();
  }).catch(err=>{console.error(err);fail()});
 }
 const links={
 'digest-mouth':'mouth','digest-esophagus':'gullet','digest-stomach':'stomach','digest-small-intestine':'small','digest-large-intestine':'large','digest-liver':'liver','digest-pancreas':'pancreas','digest-gallbladder':'bile',
 'resp-alveoli':'lungs','resp-nose':'nose','resp-trachea':'airway','resp-bronchi':'airway','resp-lungs':'lungs','circ-heart':'heart','circ-arteries':'vessels','circ-veins':'vessels','circ-capillaries':'vessels','circ-rbc':'vessels','ex-kidney':'kidney','ex-urinary-tract':'bladder','bone-ribs':'bones','muscle-biceps':'muscle','muscle-triceps':'muscle','nerve-brain':'brain','nerve-spinal':'nerves','nerve-peripheral':'nerves','sense-eye':'eye','sense-ear':'ear','sense-smell':'nose','sense-taste':'tongue','endo-pituitary':'pituitary','endo-thyroid':'thyroid','endo-adrenal':'adrenal'};
 function link(id){return Object.hasOwn(links,id)?'<a class="go-atlas" href="#/atlas-tour/'+links[id]+'">全身の中で見る　→</a>':''}
 return {markup,sync,link,partFor:id=>Object.hasOwn(links,id)?links[id]:null};
})();
