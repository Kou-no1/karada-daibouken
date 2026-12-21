window.voyageView=(()=>{
 let active;
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const markup=()=>`<div class="vx">
   <div class="vx-screen"><canvas aria-hidden="true"></canvas>
   <svg class="vt-map" aria-hidden="true"></svg>
   <span class="vx-tag">消化管</span><span class="vx-mode">2D</span>
   </div>
   <div class="vx-bar"><button data-view="left" aria-label="左へ回す">↶</button><button data-view="reset">正面</button><button data-view="right" aria-label="右へ回す">↷</button><button data-view="minus" aria-label="縮小">−</button><button data-view="plus" aria-label="拡大">＋</button></div>
   <div class="vx-time" hidden><button data-view="replay">もう一度</button><input type="range" aria-label="通った道をたどる" min="0" step="1" value="0"><output></output></div>
 </div>`;
 function mount(host,cell){
   const q=s=>host.querySelector(s),svg=q('svg'),screen=q('.vx-screen'),canvas=q('canvas');
   const model=pathways[+cell],{pts,stops}=model;
   let targets=[];
   let yaw=0,pitch=0,zoom=1,cursor=0,step=-1,raf=0,disposed=false,scene=null,reduced=false;
   const range=q('input');
   q('.vx-tag').textContent=cell?'血液の流れ':'消化管';
   function draw(){
     if(disposed)return;
     const w=screen.clientWidth,h=screen.clientHeight;
     if(!w||!h)return;
     const focus=zoom<=1?(cell?[20,154,0]:[0,170,0]):pts[cursor];
     const scale=Math.min(h/340,w/(cell?300:245))*zoom;
     const project=scene?scene.draw(w,h,yaw,pitch,zoom,focus):p=>[w/2+(p[0]-focus[0])*scale,h/2+(p[1]-focus[1])*scale];
     svg.setAttribute('viewBox','0 0 '+w+' '+h);
     let html='';
     if(!scene){
       for(let i=0;i<pts.length;i+=2){
         const [x,y]=project(pts[i]);
         const c=cell?(i<stops[3]||i>stops[9]?'#58adff':'#ff5f6f'):i<270?'#ff9178':i<826?'#ffc187':'#ed7280';
         html+='<circle cx="'+x+'" cy="'+y+'" r="'+pts[i][3]*scale+'" fill="'+c+'"/>';
       }
     }
     const [x,y]=project(pts[cursor]);
     targets=[];
     if(zoom<=1){
       const tags=cell?[[3,'肺',-1],[6,'心ぞう',-1],[9,'筋肉',1]]:[[0,'口',1],[1,'食道',-1],[2,'胃',1],[3,'小腸',1],[4,'大腸',-1],[5,'直腸',-1],[6,'こう門',1]];
       for(const [id,label,s] of tags){
         const [a,b]=project(pts[stops[id]]);
         const tx=w/2+s*Math.min(w*.39,scale*(cell?126:108)),ty=clamp(b,20,h-12);
         const accent=step===id||step<0&&id===0;
         if(!cell && step>=0 && step<6)targets.push([a,b,id],[tx,ty,id]);
         if(Math.abs(tx-a)<28)continue;
         html+='<path d="M'+a+' '+b+' L'+(tx-s*20)+' '+ty+'" stroke="#cceaff" opacity=".55"/><circle cx="'+a+'" cy="'+b+'" r="2" fill="white"/><text x="'+tx+'" y="'+(ty+5)+'" text-anchor="middle" fill="'+(accent?'#ffdb72':'#e1f5ff')+'" font-size="'+(w>400?16:13)+'" font-weight="700">'+label+'</text>';
       }
     }
     const r=step<0?15:clamp(7*scale,7,14);
     html+='<circle class="vt-beacon" cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(step<0?'none':cell?'#de2847':'#ffb31e')+'" stroke="#fff2ad" stroke-width="3"/>';
     if(step>=0)html+='<circle cx="'+x+'" cy="'+y+'" r="3" fill="white"/>';
     svg.innerHTML=html;
     range.value=cursor;
     const info=cell?(cursor>=stops[3]&&cursor<stops[9]?'酸素を運ぶ':'酸素が少ない'):cursor<145?'口・食道':cursor<267?'胃':cursor<826?'小腸':cursor<1230?'大腸':cursor<1266?'直腸':'こう門';
     q('output').textContent=info;
     range.setAttribute('aria-valuetext',info);
   }
   function move(from){
     cancelAnimationFrame(raf);
     const end=stops[Math.max(step,0)];
     if(reduced||from>=end){cursor=end;draw();return}
     const start=performance.now(),ms=clamp((end-from)*5,620,4200);
     function tick(now){
       if(disposed)return;
       const t=clamp((now-start)/ms,0,1);
       cursor=Math.round(from+(end-from)*t);draw();
       if(t<1)raf=requestAnimationFrame(tick);
     }
     tick(start);
   }
   function fallback(){
     scene?.dispose();scene=null;canvas.hidden=true;
     q('.vx-mode').textContent='2D';screen.style.touchAction='auto';
     host.querySelectorAll('[data-view="left"],[data-view="right"]').forEach(el=>el.hidden=true);
     draw();
   }
   const ro=new ResizeObserver(draw);ro.observe(screen);
   (window.loadVoyage3D?window.loadVoyage3D():import('./three/voyage-scene.js')).then(mod=>{
     if(disposed)return;
     scene=mod.createModel(canvas,model,cell,fallback);
     q('.vx-mode').textContent='3D 模型';
     draw();
   }).catch(fallback);
   range.oninput=()=>{cancelAnimationFrame(raf);cursor=+range.value;draw()};
   host.onclick=e=>{
     const key=e.target.dataset.view;
     if(!key)return;
     if(key==='replay'){
       if(reduced){cursor=cursor>=+range.max?0:Math.min(+range.max,cursor+15);draw()}
       else move(0);
       return;
     }
     if(key==='left'||key==='right')yaw=clamp(yaw+(key==='left'?-.36:.36),-1.5,1.5);
     if(key==='reset'){yaw=pitch=0;zoom=1}
     if(key==='plus'||key==='minus')zoom=clamp(zoom+(key==='plus'?.25:-.25),.5,4);
     q('[data-view="plus"]').disabled=zoom===4;
     q('[data-view="minus"]').disabled=zoom===.5;
     q('.vx-mode').textContent=(scene?'3D':'2D')+' '+Math.round(zoom*100)+'%';
     draw();
   };
   screen.onpointerdown=e=>{
     if(!e.isPrimary)return;
     screen.setPointerCapture(e.pointerId);
     const x=e.clientX,y=e.clientY,a=yaw,b=pitch;
     screen.onpointermove=p=>{
       if(!scene)return;
       yaw=clamp(a+(p.clientX-x)*.012,-1.5,1.5);
       pitch=clamp(b+(p.clientY-y)*.009,-.65,.65);draw();
     };
     screen.onpointerup=p=>{
       if(Math.hypot(p.clientX-x,p.clientY-y)>7||!targets.length)return;
       const r=screen.getBoundingClientRect();
       const near=targets.map(([a,b,id])=>[Math.hypot(x-r.left-a,y-r.top-b),id]).sort((a,b)=>a[0]-b[0])[0];
       if(near[0]<25){
         const panel=host.closest('.vt').querySelector('.vt-choices');
         const btn=panel?.querySelector('[data-trip="go'+near[1]+'"]');
         if(btn)btn.click();
         else panel?.dispatchEvent(new CustomEvent('voyage-miss',{bubbles:true}));
       }
     };
     screen.onlostpointercapture=()=>screen.onpointermove=null;
   };
   return {host,cell,update(i,reduce){
     reduced=reduce||matchMedia('(prefers-reduced-motion:reduce)').matches;
     const from=step>=0&&i===step+1?stops[step]:stops[Math.max(0,i)];
     step=i;range.max=stops[Math.max(i,0)];
     q('.vx-time').hidden=i<1;
     q('[data-view="replay"]').textContent=reduced?'コマ送り':'もう一度';
     move(from);
   },dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();scene?.dispose()}};
 }
 function sync(k,i,reduce){
   const host=document.querySelector('.vx');
   if(active&&(active.host!==host||active.cell!==(k===3))){
     active.dispose();active=null;
     if(host)host.outerHTML=markup();
   }
   const next=document.querySelector('.vx');
   if(!next)return;
   if(!active)active=mount(next,k===3);
   active.update(i,reduce);
 }
 return {markup,sync};
})();
