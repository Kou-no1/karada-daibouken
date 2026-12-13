// Mathematical analogies for exchange/absorption surfaces, not anatomical or physiological measurements.
export const EXPERIMENTS=Object.freeze({
 alveoli:Object.freeze({id:"alveoli",modelId:"S02-3D-LUNG-001",title:"肺胞と表面積",conditions:Object.freeze([1,8,27]),base:1,goal:27,art:"assets/art/zoom-alveoli.webp",prompt:"同じ体積を小さな球に分けると、球の表面積の合計はどうなる？",options:Object.freeze(["小さくなる","変わらない","大きくなる"]),correct:2,explanation:"同じ合計体積でも、小さな球に分けると表面積の合計は大きくなる。肺には多数の肺胞があり、気体交換のための広い面をもつ。実際の肺胞は独立した完全な球ではなく、肺胞壁を共有する部分もある。この模型から実際の肺胞の数・表面積・交換量は求められない。"}),
 villi:Object.freeze({id:"villi",modelId:"S02-3D-VILLI-001",title:"小腸の絨毛と表面積",conditions:Object.freeze([0,4,9,16]),base:0,goal:16,art:"assets/art/zoom-villi.webp",prompt:"同じ広さの底面に突起を増やすと、上から触れられる面と突起の側面を合わせた面積はどうなる？",options:Object.freeze(["大きくなる","変わらない","小さくなる"]),correct:0,explanation:"突起の上面は底面で覆われた円と同じ面積で、突起の側面が新たに加わる。小腸のひだ・絨毛・微絨毛は吸収面積を広げる。実際の絨毛は円柱ではなく、吸収は血流・輸送などにも関係する。この模型から実際の吸収量は求められない。"})
});
export const RADIUS=.16,HEIGHT=.55,BASE_SIDE=2;
export const getExperiment=id=>Object.hasOwn(EXPERIMENTS,id)?EXPERIMENTS[id]:null;
export function measure(id,n){
 const ex=getExperiment(id);if(!ex||!ex.conditions.includes(n))throw Error("Unknown experiment condition");
 if(id==="alveoli"){
  const radius=1/Math.cbrt(n),volume=n*4*Math.PI*radius**3/3,area=n*4*Math.PI*radius**2;
  return {radius,volume,area,baseArea:4*Math.PI,ratio:area/(4*Math.PI),count:n};
 }
 const baseArea=BASE_SIDE**2,covered=n*Math.PI*RADIUS**2,added=n*2*Math.PI*RADIUS*HEIGHT;
 return {radius:RADIUS,height:HEIGHT,baseArea,covered,topArea:covered,sideArea:added,area:baseArea-covered+covered+added,ratio:(baseArea+added)/baseArea,count:n};
}
export function placements(id,n){
 const m=measure(id,n);
 if(id==="alveoli"){
  const k=Math.round(Math.cbrt(n)),pitch=2*m.radius+.045;
  return Array.from({length:n},(_,i)=>({kind:"sphere",center:[(i%k-(k-1)/2)*pitch,(Math.floor(i/k)%k-(k-1)/2)*pitch,(Math.floor(i/(k*k))-(k-1)/2)*pitch],radius:m.radius}));
 }
 if(n===0)return [];
 const k=Math.sqrt(n),pitch=BASE_SIDE/k;
 return Array.from({length:n},(_,i)=>({kind:"post",center:[(i%k-(k-1)/2)*pitch,-.45+HEIGHT/2,(Math.floor(i/k)-(k-1)/2)*pitch],radius:RADIUS,height:HEIGHT}));
}
export function initialSurfaceState(id){const ex=getExperiment(id);if(!ex)throw Error("Unknown experiment");return {id,n:ex.base,prediction:null,observed:[],revealed:false};}
export function canExplain(s){const ex=getExperiment(s.id);return !!ex&&Number.isInteger(s.prediction)&&s.observed.includes(ex.base)&&s.observed.includes(ex.goal);}
export function transitionSurface(s,a){const ex=getExperiment(s.id);if(!a||!ex)return s;switch(a.type){
case "reset":return initialSurfaceState(s.id);
case "predict":return Number.isInteger(a.value)&&a.value>=0&&a.value<ex.options.length?{...s,prediction:a.value,observed:[],revealed:false}:s;
case "condition":return ex.conditions.includes(a.value)?{...s,n:a.value,observed:s.prediction===null?s.observed:[...new Set([...s.observed,a.value])],revealed:false}:s;
case "explain":return canExplain(s)?{...s,revealed:true}:s;
default:return s;}}
