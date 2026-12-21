import {makeCircuit,initialHeartState,transitionHeart,canExplain,currentNode,nextNode,currentValve,oxygenLabel,explanation,VALVES,CHAMBERS,PREDICTIONS} from "./heart-model.js";
const b=(a,v,label)=>'<button type="button" class="btn" data-heart-action="'+a+'" data-heart-value="'+v+'">'+label+'</button>';
export function mountHeartLesson(root,{journey,ruby=x=>x}={}){
 const route=makeCircuit(journey),t=ruby;
 const name=id=>route.find(n=>n.id===id)?.name||"";
 let state=initialHeartState(),mode="fallback",quality="low",viewport=null,scene=null,disposed=false,sequence=0;
 root.innerHTML='<section class="panel kd-heart-card"><h2>1. '+t("予想しよう")+'</h2><p>'+t("右心室から出た血液は、次にどの血管へ進む？")+'</p><div class="kd-elbow-options" role="group" aria-label="予想">'+PREDICTIONS.map(id=>b("predict",id,t(name(id)))).join("")+'</div></section><section class="panel kd-heart-card"><h2>2. '+t("血液の通り道を確かめる")+'</h2><p>人体を正面から見ると、画面の左が体の右側です。立体模型は空間関係の模式表現で、血管の実際の形・位置・長さは再現していません。</p><div class="kd-elbow-options">'+b("3d","","3D模型を開く")+b("2d","","2D図解で学ぶ")+'</div><p data-heart-status role="status">2Dでも同じ経路を観察できます。</p><div class="kd-elbow-options" role="group" aria-label="外壁表示">'+b("cut","true","内部を見る")+b("cut","false","外壁を表示")+'</div><div class="kd-heart-planar" data-heart-planar><div class="kd-heart-side"><h3>体の右側（画面左）</h3>'+["ra","rv"].map(id=>'<div data-heart-node="'+id+'">'+t(name(id))+'</div>').join('<span>↓ 三尖弁</span>')+'</div><div class="kd-heart-side"><h3>体の左側（画面右）</h3>'+["la","lv"].map(id=>'<div data-heart-node="'+id+'">'+t(name(id))+'</div>').join('<span>↓ 僧帽弁</span>')+'</div><p data-heart-cut-note></p></div><div class="kd-elbow-canvas-host" data-heart-canvas hidden></div><div data-heart-camera hidden><p>ドラッグ・ピンチ・キーボード・ボタンで視点を操作。模型は自動回転しません。</p><div class="kd-elbow-options">'+[["left","左へ回す"],["right","右へ回す"],["front","正面"],["side","側面"],["in","＋ 拡大"],["out","− 縮小"],["reset","視点を戻す"]].map(([v,l])=>b("camera",v,l)).join("")+b("quality","low","軽量")+b("quality","standard","標準")+'</div></div><p class="fine">赤と青は経路の酸素状態の模式色です。血液は青くなりません。黄色は現在の経路や選んだ部位、矢印は進む向きを示します。弁の輪は位置の記号で開閉動作ではありません。</p><div class="kd-heart-active" aria-live="polite"><h3 data-heart-current></h3><p data-heart-oxygen></p><p data-heart-info></p><p data-heart-valve></p><p data-heart-next></p></div><div class="kd-elbow-options">'+b("previous","","← 1地点戻る")+b("next","","次へ進む →")+'</div><p data-heart-progress></p><ol class="kd-heart-route">'+route.map(n=>'<li data-heart-route-node="'+n.id+'"><strong>'+t(n.name)+'</strong><small>'+oxygenLabel(n)+'</small></li>').join("")+'</ol><p>最後は大静脈へ戻る（循環）。ステップは時間・心拍・血圧の測定値ではありません。</p></section><section class="panel kd-heart-card"><h2>3. '+t("4つの部屋と4つの弁を調べる")+'</h2><div class="kd-elbow-options" role="group" aria-label="部位">'+b("part","all","全体")+CHAMBERS.map(id=>b("part",id,t(name(id)))).join("")+VALVES.map(v=>b("part",v.id,t(v.name))).join("")+'</div><p data-heart-part-info aria-live="polite"></p><h2>4. '+t("わかったことを説明する")+'</h2><p>予想を選び、12地点を一周してから確かめよう。</p>'+b("explain","","予想と観察を確かめる")+'<p data-heart-explanation hidden role="status"></p><p>肺へ向かう血液と全身へ向かう血液の違いを自分の言葉で説明しよう。</p>'+b("reset","","もう一度実験する")+'</section><details class="panel kd-elbow-reference"><summary>心臓の精細イラストで観察（参考図）</summary><img class="kd-heart-reference" src="assets/art/zoom-heart.webp" alt="心臓内部の生成参考イラスト" loading="lazy"><p>別構図の参考図であり、3Dと同一標本ではありません。正確な接続は経路と解説で確認します。</p></details>';
 const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)],host=q("[data-heart-canvas]");
 function status(msg){q("[data-heart-status]").textContent=msg;}
 function stats(){if(viewport)for(const [k,value] of Object.entries(viewport.stats()))host.dataset[k]=String(value);}
 function paint(){
  if(disposed)return;const n=currentNode(route,state),to=nextNode(route,state),val=currentValve(route,state);
  Object.assign(root.dataset,{heartMode:mode,heartStep:String(state.steps),heartCurrent:n.id,heartCut:String(state.cut),heartPart:state.part});
  q("[data-heart-current]").textContent="現在地："+n.name;
  q("[data-heart-oxygen]").textContent=oxygenLabel(n);
  q("[data-heart-info]").innerHTML=t(n.text);
  q("[data-heart-valve]").textContent=val?"次に通る弁："+val.name+"｜"+val.info:"";
  q("[data-heart-next]").textContent="次の地点："+to.name;
  q("[data-heart-progress]").textContent="観察 "+state.steps+" / "+route.length+(state.steps===route.length?"（1周）":"");
  q("[data-heart-cut-note]").textContent=state.cut?"内部の4つの部屋を示す模式図":"外壁を表示する設定。2Dでは部屋名を見られます。";
  const part=VALVES.find(v=>v.id===state.part),node=route.find(v=>v.id===state.part);
  q("[data-heart-part-info]").textContent=part?part.name+"："+part.info:node?node.name+"："+node.text:"部屋または弁を選んで説明を読もう。";
  for(const e of qa("[data-heart-node],[data-heart-route-node]")){const id=e.dataset.heartNode||e.dataset.heartRouteNode;e.classList.toggle("kd-heart-current",id===n.id);e.classList.toggle("kd-heart-selected",id===state.part);if(id===n.id)e.setAttribute("aria-current","step");else e.removeAttribute("aria-current");}
  for(const el of qa("[data-heart-action]")){const a=el.dataset.heartAction,v=el.dataset.heartValue;if(a==="predict")el.setAttribute("aria-pressed",String(state.prediction===v));if(a==="part")el.setAttribute("aria-pressed",String(state.part===v));if(a==="cut")el.setAttribute("aria-pressed",String(state.cut===(v==="true")));if(a==="quality")el.setAttribute("aria-pressed",String(quality===v));if(a==="next")el.disabled=!state.prediction||state.steps>=route.length;if(a==="previous")el.disabled=state.steps===0;if(a==="explain")el.disabled=!canExplain(route,state);if(a==="3d")el.disabled=mode!=="fallback";if(a==="2d")el.setAttribute("aria-pressed",String(mode==="fallback"));}
  const out=q("[data-heart-explanation]");out.hidden=!state.revealed;const correct=route[(route.findIndex(n=>n.id==="rv")+1)%route.length].id;
  out.textContent=state.revealed?(state.prediction===correct?"予想と観察が一致したね。":"予想と観察の違いに気づいたね。")+explanation:"";
  q("[data-heart-planar]").hidden=mode==="ready";host.hidden=mode==="fallback";q("[data-heart-camera]").hidden=mode!=="ready";
  if(viewport&&scene){scene.update(state);viewport.render();stats();}
 }
 function stop(msg){sequence++;const v=viewport,s=scene;viewport=null;scene=null;v?.destroy();s?.dispose();mode="fallback";host.replaceChildren();for(const k of Object.keys(host.dataset))if(k!=="heartCanvas")delete host.dataset[k];if(msg)status(msg);if(!disposed)paint();}
 async function open(){if(disposed||mode!=="fallback")return;const seq=++sequence;mode="loading";status("3Dを準備しています。2Dでも続けられます。");paint();try{
  const [{createViewport},{buildHeartScene}]=await Promise.all([import("./engine.js"),import("./heart-scene.js")]);
  if(disposed||seq!==sequence||!root.isConnected)return;
  scene=buildHeartScene(route);scene.update(state);viewport=createViewport(host,scene.root,msg=>{if(!disposed&&seq===sequence)stop(msg);});mode="ready";viewport.setQuality(quality);if(mode!=="ready")return;status("3D表示中。視点と部位を切り替えよう。");paint();
 }catch{if(!disposed&&seq===sequence)stop("3Dを利用できないため2D図解に切り替えました。同じ学習を続けられます。");}}
 const events=new AbortController();
 root.addEventListener("click",e=>{const el=e.target.closest?.("[data-heart-action]");if(!el||!root.contains(el)||el.disabled)return;const {heartAction:a,heartValue:v}=el.dataset;
 if(a==="3d"){void open();return;}if(a==="2d"){stop("2D図解で学習しています。");return;}
 if(a==="camera"){if(!viewport)return;const controls={left:()=>viewport.rotate(-.25,0),right:()=>viewport.rotate(.25,0),front:()=>viewport.view("front"),side:()=>viewport.view("side"),in:()=>viewport.zoom(.85),out:()=>viewport.zoom(1.18),reset:()=>viewport.view("reset")};if(Object.hasOwn(controls,v)){controls[v]();stats();}return;}
 if(a==="quality"){quality=v==="standard"?"standard":"low";viewport?.setQuality(quality);paint();return;}
 state=transitionHeart(route,state,{type:a,value:a==="cut"?v==="true":v});if(a==="reset")viewport?.view("reset");paint();
 },{signal:events.signal});
 root.dataset.heartMounted="true";paint();return ()=>{if(disposed)return;disposed=true;events.abort();stop();};
}
