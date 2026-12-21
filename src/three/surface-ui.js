import {getExperiment,measure,placements,initialSurfaceState,transitionSurface,canExplain} from "./surface-model.js";
const button=(a,v,label)=>'<button type="button" class="btn" data-surface-action="'+a+'" data-surface-value="'+v+'">'+label+'</button>';
const fmt=x=>Number(x).toFixed(2);
export function mountSurfaceLesson(root,{id,ruby=x=>x}={}){
 const ex=getExperiment(id);if(!ex)throw Error("Unknown experiment");
 const t=ruby;let state=initialSurfaceState(id),mode="fallback",quality="low",viewport=null,scene=null,disposed=false,sequence=0;
 const isLung=id==="alveoli";
 root.innerHTML='<section class="panel kd-surface-card"><h2>1. 予想しよう</h2><p>'+t(ex.prompt)+'</p><div class="kd-elbow-options" role="group" aria-label="予想">'+ex.options.map((v,i)=>button("predict",i,t(v))).join("")+'</div></section><section class="panel kd-surface-card"><h2>2. 条件を変えて比べよう</h2><p>'+t(isLung?"合計体積を同じにした理想的な球の模型。球どうしは接触しません。":"底面の広さは同じ。半径と高さが同じ円柱を増やす模型。底面の裏面・外周の側面は数えません。")+'</p><div class="kd-elbow-options" role="group" aria-label="模型の個数">'+ex.conditions.map(n=>button("condition",n,isLung?n+"個の球":n===0?"平らな面":n+"本の突起")).join("")+'</div><div class="kd-elbow-options" role="group" aria-label="表示方式">'+button("3d","","3D模型を開く")+button("2d","","2D図解で学ぶ")+'</div><p data-surface-status role="status">2Dでも同じ条件を比較できます。</p><div class="kd-surface-planar" data-surface-planar role="img"></div><div class="kd-elbow-canvas-host" data-surface-canvas hidden></div><div data-surface-camera hidden><p>ドラッグ・ピンチ、キーボード、ボタンで視点を操作。自動回転しません。</p><div class="kd-elbow-options">'+[["left","左へ回す"],["right","右へ回す"],["front","正面"],["top","上から"],["in","＋ 拡大"],["out","− 縮小"],["reset","視点を戻す"]].map(([v,l])=>button("camera",v,l)).join("")+button("quality","low","軽量")+button("quality","standard","標準")+'</div></div><div class="kd-surface-metrics" aria-live="polite"><p data-surface-fixed></p><p data-surface-area></p><p data-surface-ratio></p><div class="kd-surface-bar-track" aria-hidden="true"><div data-surface-bar></div></div><p class="fine">面積の単位は模型だけの単位。基準＝1倍。長さ・面積・体積は人体の実測値ではありません。</p></div><details><summary>計算の仕組みを見る（発展）</summary><p data-surface-formula></p></details><p class="fine">'+(isLung?"実際の肺胞は独立した球ではありません。この模型では気体交換の速度や量は計算しません。":"実際の絨毛は円柱ではありません。突起の数による吸収量は計算しません。")+'</p></section><section class="panel kd-surface-card"><h2>3. 観察から説明しよう</h2><p data-surface-progress></p>'+button("explain","","予想と観察を確かめる")+'<p data-surface-explanation hidden role="status"></p><p>表面積と器官の働きの関係を自分の言葉で説明しよう。</p>'+button("reset","","もう一度実験する")+'</section><section class="panel kd-surface-card"><h2>4. 人体の参考図で見比べる</h2><img class="kd-heart-reference" src="'+ex.art+'" alt="'+(isLung?"肺胞":"小腸の絨毛")+'の生成参考イラスト" loading="lazy"><p>別構図の生成参考図です。数学模型と同じ形や倍率ではありません。</p><a class="btn primary" href="#/observe/'+id+'">精細観察室で調べる</a> <a class="btn" href="#/body-compare/lung-gut/basic">肺胞と小腸の絨毛を比較する</a></section>';
 const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)],host=q("[data-surface-canvas]");
 function status(msg){q("[data-surface-status]").textContent=msg;}
 function planar(m){
  const el=q("[data-surface-planar]");el.replaceChildren();
  if(isLung){
   const label=document.createElement("p");label.className="kd-surface-planar-label";label.textContent="球を並べて見た断面イメージ（重ならないように展開）";el.append(label);
   const cells=document.createElement("div");cells.className="kd-surface-discs";
   for(let i=0;i<state.n;i++){const o=document.createElement("span");o.className="kd-surface-disc";o.style.width=(24*m.radius)+"%";o.style.aspectRatio="1";cells.append(o);}
   el.append(cells);
  }else{
   const label=document.createElement("p");label.className="kd-surface-planar-label";label.textContent="上から見た底面（円は突起の上面）";el.append(label);
   const slab=document.createElement("div");slab.className="kd-surface-slab";
   for(const p of placements(id,state.n)){const o=document.createElement("span");o.className="kd-surface-post";o.style.left=((p.center[0]+1)*50)+"%";o.style.top=((p.center[2]+1)*50)+"%";o.style.width=(p.radius*100)+"%";slab.append(o);}
   el.append(slab);
   const profile=document.createElement("p");profile.className="fine";profile.textContent=state.n===0?"突起なし：平らな面のみ":"各円柱には高さのある側面もあります。その側面を合計します。";el.append(profile);
  }
  el.setAttribute("aria-label",(isLung?"球の個数 "+state.n+"、合計体積一定。":"突起の個数 "+state.n+"、底面一定。")+"表面積 "+fmt(m.area)+"、基準の "+fmt(m.ratio)+" 倍。");
 }
 function stats(){if(viewport)for(const [k,v] of Object.entries(viewport.stats()))host.dataset[k]=String(v);}
 function paint(){
  if(disposed)return;const m=measure(id,state.n),max=measure(id,ex.goal).ratio;
  Object.assign(root.dataset,{surfaceMode:mode,surfaceId:id,surfaceCount:String(state.n),surfaceRatio:String(m.ratio)});
  q("[data-surface-fixed]").textContent=isLung?"合計体積： "+fmt(m.volume)+"（一定）":"底面積： "+fmt(m.baseArea)+"（一定）";
  q("[data-surface-area]").textContent="表面積の合計： "+fmt(m.area);
  q("[data-surface-ratio]").textContent="基準の "+fmt(m.ratio)+" 倍";
  q("[data-surface-bar]").style.width=(100*m.ratio/max)+"%";
  q("[data-surface-formula]").textContent=isLung?"球の表面積＝4πr²、体積＝4πr³/3。半径＝1÷∛個数。表面積の合計＝個数×4πr²。":"底面積4 − 覆われた円の面積 ＋ 円柱上面積 ＋ 側面積。円の面積は相殺。合計＝4＋個数×2π×半径0.16×高さ0.55。";
  q("[data-surface-progress]").textContent=state.prediction===null?"まず予想を選ぼう。":"基準："+(state.observed.includes(ex.base)?"観察済み":"未観察")+" ／ 最大条件："+(state.observed.includes(ex.goal)?"観察済み":"未観察");
  const out=q("[data-surface-explanation]");out.hidden=!state.revealed;out.textContent=state.revealed?(state.prediction===ex.correct?"予想と観察が一致したね。":"予想と観察の違いに気づいたね。")+ex.explanation:"";
  for(const e of qa("[data-surface-action]")){const a=e.dataset.surfaceAction,v=e.dataset.surfaceValue,pressed={predict:state.prediction===Number(v),condition:state.n===Number(v),quality:v===quality,"2d":mode==="fallback"};if(Object.hasOwn(pressed,a))e.setAttribute("aria-pressed",String(pressed[a]));if(a==="3d")e.disabled=mode!=="fallback";if(a==="explain")e.disabled=!canExplain(state);}
  planar(m);q("[data-surface-planar]").hidden=mode==="ready";host.hidden=mode==="fallback";q("[data-surface-camera]").hidden=mode!=="ready";
  if(viewport&&scene){scene.update(state);viewport.render();stats();}
 }
 function stop(message){sequence++;const v=viewport,m=scene;viewport=null;scene=null;v?.destroy();m?.dispose();mode="fallback";host.replaceChildren();for(const k of Object.keys(host.dataset))if(k!=="surfaceCanvas")delete host.dataset[k];if(message)status(message);if(!disposed)paint();}
 async function open(){if(disposed||mode!=="fallback")return;const seq=++sequence;mode="loading";status("3Dを読み込み中。2Dでも学べます。");paint();try{
  const [{createViewport},{buildSurfaceScene}]=await Promise.all([import("./engine.js"),import("./surface-scene.js")]);
  if(disposed||seq!==sequence||!root.isConnected)return;scene=buildSurfaceScene(id);scene.update(state);viewport=createViewport(host,scene.root,msg=>{if(!disposed&&seq===sequence)stop(msg);});mode="ready";viewport.setQuality(quality);if(mode!=="ready")return;status("3D表示中。条件と視点を切り替えよう。");paint();
 }catch{if(!disposed&&seq===sequence)stop("3Dを利用できないため2D図解に切り替えました。同じ実験を続けられます。");}}
 const events=new AbortController();root.addEventListener("click",e=>{const b=e.target.closest?.("[data-surface-action]");if(!b||!root.contains(b)||b.disabled)return;const {surfaceAction:a,surfaceValue:v}=b.dataset;
 if(a==="3d"){void open();return;}if(a==="2d"){stop("2D図解で学習しています。");return;}
 if(a==="quality"){quality=v==="standard"?"standard":"low";viewport?.setQuality(quality);paint();return;}
 if(a==="camera"){if(!viewport)return;const controls={left:()=>viewport.rotate(-.25,0),right:()=>viewport.rotate(.25,0),front:()=>viewport.view("front"),top:()=>viewport.view("top"),in:()=>viewport.zoom(.85),out:()=>viewport.zoom(1.18),reset:()=>viewport.view("reset")};if(Object.hasOwn(controls,v)){controls[v]();stats();}return;}
 state=transitionSurface(state,{type:a,value:a==="predict"||a==="condition"?Number(v):v});if(a==="reset")viewport?.view("reset");paint();
 },{signal:events.signal});root.dataset.surfaceMounted="true";paint();return ()=>{if(disposed)return;disposed=true;events.abort();stop();};
}
