// The existing blood journey supplies canonical directed edges and names.
export const MODEL_ID="S02-3D-HEART-001";
export const REQUIRED_IDS=Object.freeze(["vena","ra","rv","pa","lungcap","pv","la","lv","aorta","arteries","tissue","veins"]);
export const CHAMBERS=Object.freeze(["ra","rv","la","lv"]);
export const VALVES=Object.freeze([
 Object.freeze({id:"tricuspid",from:"ra",to:"rv",name:"三尖弁",info:"右心房と右心室の間。血液が逆向きに流れるのを防ぐ。"}),
 Object.freeze({id:"pulmonary",from:"rv",to:"pa",name:"肺動脈弁",info:"右心室から肺動脈へ出る場所。逆流を防ぐ。"}),
 Object.freeze({id:"mitral",from:"la",to:"lv",name:"僧帽弁",info:"左心房と左心室の間。逆流を防ぐ。"}),
 Object.freeze({id:"aortic",from:"lv",to:"aorta",name:"大動脈弁",info:"左心室から大動脈へ出る場所。逆流を防ぐ。"})
]);
export const PREDICTIONS=Object.freeze(["pa","aorta","pv"]);
export const POSITIONS=Object.freeze(Object.fromEntries(Object.entries({
 vena:[-1.34,.65,.08],ra:[-.62,.52,.08],rv:[-.62,-.42,.08],pa:[-1.38,.02,-.42],lungcap:[0,1.36,-.42],pv:[1.38,.85,-.42],la:[.62,.52,.08],lv:[.62,-.42,.08],aorta:[1.38,-.10,.46],arteries:[1.38,-.99,.46],tissue:[0,-1.49,.46],veins:[-1.38,-.99,.46]
}).map(([id,p])=>[id,Object.freeze(p)])));
export function makeCircuit(journey){
 if(!journey||journey.id!=="blood"||journey.cycle!==true||!Array.isArray(journey.nodes)||!Array.isArray(journey.edges)||journey.nodes.length!==12||journey.edges.length!==12)throw Error("Invalid blood journey");
 const nodes=new Map(journey.nodes.map(n=>[n.id,n])),edges=new Map();
 if(nodes.size!==12||REQUIRED_IDS.some(id=>!nodes.has(id)))throw Error("Invalid blood node IDs");
 for(const e of journey.edges){if(!nodes.has(e.from)||!nodes.has(e.to)||edges.has(e.from)||e.kind!=="blood")throw Error("Invalid blood edge");edges.set(e.from,e.to);}
 const route=[],visited=new Set();let id="vena";
 for(let i=0;i<12;i++){if(visited.has(id)||!nodes.has(id))throw Error("Broken cycle");visited.add(id);const n=nodes.get(id);if(typeof n.name!=="string"||typeof n.text!=="string"||!["high","low","exchange"].includes(n.oxygen))throw Error("Invalid blood content");route.push(Object.freeze({...n}));id=edges.get(id);}
 if(id!=="vena"||route.some((n,i)=>n.id!==REQUIRED_IDS[i])||VALVES.some(v=>edges.get(v.from)!==v.to))throw Error("Blood direction differs from reviewed route");
 return Object.freeze(route);
}
export const initialHeartState=()=>({index:0,steps:0,prediction:null,part:"all",cut:true,revealed:false});
export const currentNode=(route,s)=>route[s.index];
export const nextNode=(route,s)=>route[(s.index+1)%route.length];
export const currentValve=(route,s)=>VALVES.find(v=>v.from===currentNode(route,s).id&&v.to===nextNode(route,s).id)||null;
export const canExplain=(route,s)=>PREDICTIONS.includes(s.prediction)&&s.steps===route.length;
export const oxygenLabel=n=>n.oxygen==="low"?"酸素が少ない":n.oxygen==="high"?"酸素が多い":"酸素・二酸化炭素の交換";
export function transitionHeart(route,s,a){
 if(!a||typeof a!=="object")return s;
 switch(a.type){
 case "reset":return initialHeartState();
 case "predict":return PREDICTIONS.includes(a.value)?{...s,index:0,steps:0,prediction:a.value,revealed:false}:s;
 case "next":return s.prediction&&s.steps<route.length?{...s,index:(s.index+1)%route.length,steps:s.steps+1,revealed:false}:s;
 case "previous":return s.steps>0?{...s,index:(s.index+route.length-1)%route.length,steps:s.steps-1,revealed:false}:s;
 case "cut":return typeof a.value==="boolean"?{...s,cut:a.value}:s;
 case "part":return ["all",...CHAMBERS,...VALVES.map(v=>v.id)].includes(a.value)?{...s,part:a.value}:s;
 case "explain":return canExplain(route,s)?{...s,revealed:true}:s;
 default:return s;
 }
}
export const explanation="全身から右心房・右心室へ戻った血液は肺へ向かい、肺で酸素を受け取ります。肺から左心房・左心室へ戻り、全身へ送られます。4つの弁は血液の逆流を防ぎます。体では循環が連続して進みます。";
