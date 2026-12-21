import {LAYERS,PARTS,TASKS,getPart,getTask,validateCatalogue,initialBodyState,transitionBody,visibleParts,canExplain,shapeProjection,shapeColor} from "./body-model.js";
const button=(a,v,label)=>'<button class="btn" type="button" data-body3d-action="'+a+'" data-body3d-value="'+v+'">'+label+'</button>';
const views={front:"正面｜画面左＝体の右",back:"背面｜画面左＝体の左",side:"側面｜画面左＝体の前"};
export function mountBodyLesson(root,{organs,ruby=x=>x}={}){
 validateCatalogue(organs);const t=ruby;let state=initialBodyState(),mode="fallback",quality="low",viewport=null,scene=null,disposed=false,sequence=0;
 root.innerHTML='<section class="panel kd-fullbody-card"><h2>1. 予想しよう</h2><div class="kd-elbow-options" role="group" aria-label="観察課題">'+TASKS.map(q=>button("task",q.id,t(q.title))).join("")+'</div><p data-body3d-question></p><div class="kd-elbow-options" data-body3d-predictions role="group" aria-label="予想を選ぶ"></div></section><section class="panel kd-fullbody-card"><h2>2. 層と視点を切り替える</h2><p>代表部位だけの配置模型です。器官の形・寸法・血管の接続・全身の骨や筋肉の数を再現するものではありません。</p><div class="kd-elbow-options" role="group" aria-label="表示する系統">'+LAYERS.map(l=>button("layer",l.id,t(l.name))).join("")+button("preset","all","すべて表示")+button("preset","organs","内臓だけ")+'</div><p data-body3d-layers role="status"></p><div class="kd-elbow-options">'+button("3d","","3D模型を開く")+button("2d","","2D図解で学ぶ")+'</div><p data-body3d-status role="status">2Dでも同じ部位と課題を観察できます。</p><div class="kd-elbow-options" role="group" aria-label="視点">'+button("view","front","正面")+button("view","back","背面")+button("view","side","側面")+'</div><p data-body3d-orientation></p><div class="kd-fullbody-planar" data-body3d-planar role="img" aria-label="人体部位の2D配置模式図"></div><div class="kd-elbow-canvas-host kd-fullbody-canvas" data-body3d-canvas hidden></div><div data-body3d-camera hidden><p>ドラッグ・ピンチ、ボタン・キーボードで視点を変更。自由回転後は正面・背面・側面ボタンで方向を確認しよう。</p><div class="kd-elbow-options">'+[["left","左へ回す"],["right","右へ回す"],["in","＋ 拡大"],["out","− 縮小"],["reset","視点を戻す"]].map(([v,l])=>button("camera",v,l)).join("")+button("quality","low","軽量")+button("quality","standard","標準")+'</div></div><p class="fine">血管は代表分布の模式線。接続や流れは心臓の3D実験室で学びます。青は模式色で、血液は青くありません。</p><h3>部位を選んで調べる</h3><div class="kd-fullbody-part-groups">'+LAYERS.map(l=>'<section><h4>'+t(l.name)+'</h4><div class="kd-elbow-options">'+PARTS.filter(p=>p.layer===l.id).map(p=>button("select",p.id,t(p.name))).join("")+'</div></section>').join("")+'</div><div class="kd-fullbody-info" aria-live="polite"><h3 data-body3d-name></h3><p data-body3d-location></p><p data-body3d-detail></p><figure data-body3d-art hidden><img alt="" loading="lazy"><figcaption>既存の独立した生成参考図（模型とは別資料）</figcaption></figure><a class="btn" data-body3d-atlas hidden>図鑑でさらに調べる</a></div></section><section class="panel kd-fullbody-card"><h2>3. 観察と予想をつなげる</h2><p data-body3d-progress></p>'+button("explain","","わかったことを確かめる")+'<p data-body3d-explanation hidden role="status"></p><p>部位の関係を自分の言葉で説明しよう。</p>'+button("reset","","もう一度実験する")+'</section>';
 const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)],host=q("[data-body3d-canvas]");
 function status(msg){q("[data-body3d-status]").textContent=msg;}
 function planar(){
  const el=q("[data-body3d-planar]"),items=visibleParts(state);el.replaceChildren();
  const coord=p=>[50+p[0]*25,50-p[1]*25];
  for(const p of items)for(const shape of p.shapes){
   const v=shapeProjection(shape,state.view),s=document.createElement("span");s.className="kd-fullbody-shape"+(p.id===state.selected?" selected":"");s.dataset.body3dShape=p.id;s.style.backgroundColor=shapeColor(p);
   if(v.kind==="ellipsoid"){const [x,y]=coord(v.c);s.style.left=x+"%";s.style.top=y+"%";s.style.width=v.s[0]*50+"%";s.style.height=v.s[1]*50+"%";s.style.transform="translate(-50%,-50%)";}
   else{const [x,y]=coord(v.a),[bx,by]=coord(v.b),dx=bx-x,dy=by-y;s.classList.add("line");s.style.left=x+"%";s.style.top=y+"%";s.style.width=Math.max(v.r*50,Math.hypot(dx,dy))+"%";s.style.height=v.r*50+"%";s.style.transform="translateY(-50%) rotate("+Math.atan2(dy,dx)+"rad)";}
   if(p.id===state.selected)s.style.zIndex="5";el.append(s);
  }
  el.setAttribute("aria-label","人体配置の模式図。"+views[state.view]+"。表示："+items.map(p=>p.name).join("、")+(state.selected?"。選択："+getPart(state.selected).name:""));
 }
 function stats(){if(viewport)for(const [k,v] of Object.entries(viewport.stats()))host.dataset[k]=String(v);}
 function updateView(){if(viewport){viewport.view(state.view);stats();}}
 function paint(){
  if(disposed)return;const task=getTask(state.taskId),p=getPart(state.selected);
  Object.assign(root.dataset,{body3dMode:mode,body3dLayers:state.layers.join(","),body3dSelected:state.selected||"",body3dView:state.view,body3dTask:task.id});
  q("[data-body3d-question]").textContent=task.prompt;
  const preds=q("[data-body3d-predictions]");if(preds.dataset.task!==task.id){preds.dataset.task=task.id;preds.innerHTML=task.options.map((v,i)=>button("predict",i,t(v))).join("");}
  q("[data-body3d-layers]").textContent="表示中："+(LAYERS.filter(l=>state.layers.includes(l.id)).map(l=>l.name).join("・")||"なし。部位や系統を選んで表示できます。");
  q("[data-body3d-orientation]").textContent="視点の基準："+views[state.view]+"（自由回転中は基準から変化します）";
  q("[data-body3d-name]").textContent=p?p.name:"部位を選ぶと説明が表示されます。";
  q("[data-body3d-location]").textContent=p?"位置："+p.location:"";q("[data-body3d-detail]").textContent=p?p.detail:"";
  const art=q("[data-body3d-art]"),img=art.querySelector("img"),link=q("[data-body3d-atlas]");art.hidden=!p;link.hidden=!p;if(p){if(img.getAttribute("src")!==p.art)img.setAttribute("src",p.art);img.alt=p.name+"の参考イラスト";link.href="#/atlas/"+p.id;}
  q("[data-body3d-progress]").textContent=state.prediction===null?"まず予想を選ぼう。":task.required.map(id=>getPart(id).name+"："+(state.observed.includes(id)?"観察済み":"未観察")).join(" ／ ")+" ／ "+({front:"正面",back:"背面",side:"側面"}[task.view])+"の視点："+(state.views.includes(task.view)?"確認済み":"未確認");
  const out=q("[data-body3d-explanation]");out.hidden=!state.revealed;out.textContent=state.revealed?(state.prediction===task.correct?"予想と観察が一致したね。":"予想と観察の違いに気づいたね。")+task.explanation:"";
  for(const e of qa("[data-body3d-action]")){const a=e.dataset.body3dAction,v=e.dataset.body3dValue,pressed={task:task.id===v,layer:state.layers.includes(v),select:p?.id===v,view:state.view===v,predict:state.prediction===Number(v),quality:quality===v,"2d":mode==="fallback"};if(Object.hasOwn(pressed,a))e.setAttribute("aria-pressed",String(pressed[a]));if(a==="explain")e.disabled=!canExplain(state);if(a==="3d")e.disabled=mode!=="fallback";}
  planar();q("[data-body3d-planar]").hidden=mode==="ready";host.hidden=mode==="fallback";q("[data-body3d-camera]").hidden=mode!=="ready";
  if(viewport&&scene){scene.update(state);viewport.render();stats();}
 }
 function stop(message){sequence++;const v=viewport,m=scene;viewport=null;scene=null;v?.destroy();m?.dispose();mode="fallback";host.replaceChildren();for(const k of Object.keys(host.dataset))if(k!=="body3dCanvas")delete host.dataset[k];if(message)status(message);if(!disposed)paint();}
 async function open(){if(disposed||mode!=="fallback")return;const seq=++sequence;mode="loading";status("3Dを読み込み中。2Dでも続けられます。");paint();try{const [{createViewport},{buildBodyScene}]=await Promise.all([import("./engine.js"),import("./body-scene.js")]);if(disposed||seq!==sequence||!root.isConnected)return;scene=buildBodyScene();scene.update(state);viewport=createViewport(host,scene.root,msg=>{if(!disposed&&seq===sequence)stop(msg);});mode="ready";viewport.setQuality(quality);if(mode!=="ready")return;updateView();if(mode!=="ready")return;status("3D表示中。層・部位・視点を切り替えよう。");paint();}catch{if(!disposed&&seq===sequence)stop("3Dを利用できないため2D図解に切り替えました。同じ課題を続けられます。");}}
 const events=new AbortController();root.addEventListener("click",e=>{const b=e.target.closest?.("[data-body3d-action]");if(!b||!root.contains(b)||b.disabled)return;const {body3dAction:a,body3dValue:v}=b.dataset;if(a==="3d"){void open();return;}if(a==="2d"){stop("2D図解で学習しています。");return;}
 if(a==="quality"){quality=v==="standard"?"standard":"low";viewport?.setQuality(quality);paint();return;}
 if(a==="camera"){if(!viewport)return;const controls={left:()=>viewport.rotate(-.25,0),right:()=>viewport.rotate(.25,0),in:()=>viewport.zoom(.85),out:()=>viewport.zoom(1.18),reset:()=>viewport.view(state.view)};if(Object.hasOwn(controls,v)){controls[v]();stats();}return;}
 state=transitionBody(state,{type:a,value:a==="predict"?Number(v):v});if(a==="view"||a==="reset")updateView();paint();
 },{signal:events.signal});
 root.dataset.body3dMounted="true";paint();return ()=>{if(disposed)return;disposed=true;events.abort();stop();};
}
