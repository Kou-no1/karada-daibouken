// Canonical educational state and geometry. No DOM, renderer, network or storage.
export const MODEL_ID="S02-3D-ELBOW-001";
export const POSES=Object.freeze([0,45,90,120]);
export const PREDICTIONS=Object.freeze(["flexor","extensor","same"]);
export const PARTS=Object.freeze(["all","bone","flexor","extensor"]);
export const initialState=()=>({angle:0,prediction:null,observed:[],revealed:false,part:"all"});
export const canExplain=s=>PREDICTIONS.includes(s.prediction)&&s.observed.includes(0)&&s.observed.some(x=>x>=90);
export function transition(s,action){
 if(!action||typeof action!=="object")return s;
 switch(action.type){
 case "reset":return initialState();
 case "predict":return PREDICTIONS.includes(action.value)?{...s,prediction:action.value,observed:[],revealed:false}:s;
 case "pose":{
  const v=action.value;
  if(!POSES.includes(v))return s;
  return {...s,angle:v,observed:PREDICTIONS.includes(s.prediction)?[...new Set([...s.observed,v])]:[],revealed:false};
 }
 case "part":return PARTS.includes(action.value)?{...s,part:action.value}:s;
 case "explain":return canExplain(s)?{...s,revealed:true}:s;
 default:return s;
 }
}
const rotate=(p,theta)=>[p[0]*Math.cos(theta)-p[1]*Math.sin(theta),p[0]*Math.sin(theta)+p[1]*Math.cos(theta),p[2]];
export const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
// Dimensionless schematic coordinates, not measured anatomy or joint range.
export function poseGeometry(angle){
 if(!POSES.includes(angle))throw new RangeError("Unknown model pose");
 const theta=angle*Math.PI/180,move=p=>rotate(p,theta);
 return {
  joint:[0,0,0],upper:[[0,0.08,0],[0,1.55,0]],
  radius:[move([0,-0.08,0.14]),move([0,-1.48,0.14])],
  ulna:[move([0,-0.08,-0.14]),move([0,-1.48,-0.14])],
  flexor:[[0.35,1.45,0.23],move([0.12,-0.48,0.23])],
  extensor:[[-0.36,1.43,-0.23],move([-0.22,0.10,-0.23])]
 };
}
export function observation(angle){
 const p=poseGeometry(angle),base=poseGeometry(0);
 return {flexor:angle===0?"基準":length(...p.flexor)<length(...base.flexor)?"短い":"長い",
         extensor:angle===0?"基準":length(...p.extensor)>length(...base.extensor)?"長い":"短い"};
}
export const partText=Object.freeze({
 all:"骨・関節と、前側・後ろ側の筋肉のモデルを見くらべよう。",
 bone:"骨と関節：骨が体を支え、ひじの関節を中心に前腕が動く。",
 flexor:"前側：上腕二頭筋など。ひじを曲げる働きに関わる。",
 extensor:"後ろ側：上腕三頭筋など。ひじを伸ばす働きに関わる。"
});
export const explanation="この模式模型では、ひじを曲げると前側の筋肉モデルが短くなり、後ろ側は長くなります。実際のひじにはほかの筋肉も関わり、力の入れ方や負荷によって筋の活動は変わります。模型の長さ・角度は人体の測定値ではありません。";
