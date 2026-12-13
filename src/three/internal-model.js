export const kidneyParts=[
{id:"kidney-overview",name:"腎臓全体",detail:"皮質・髄質・腎盂と血管・尿管の位置関係を示す模式図。"},
{id:"glomerulus",name:"糸球体",detail:"毛細血管の集まり。水や小さな溶質などがろ過される。血球や多くのタンパク質は通常ろ過されにくい。"},
{id:"capsule",name:"ボーマン嚢",detail:"糸球体でろ過された液を受け取り、尿細管へ導く。"},
{id:"tubule",name:"尿細管",detail:"水や必要な物質の多くを再吸収し、物質の分泌も受けながら液の成分を調整する。"},
{id:"capillaries",name:"尿細管周囲の毛細血管",detail:"尿細管との間で物質が移動し、必要な水や溶質などを血液へ戻す。"},
{id:"collecting",name:"集合管",detail:"複数のネフロンから液を集め、腎盂の方向へ運ぶ。"}];
export const cellParts=[
{id:"membrane",name:"細胞膜",detail:"細胞の内外を隔て、物質の出入りを調節する。"},
{id:"cytoplasm",name:"細胞質",detail:"細胞質基質と細胞小器官を含み、さまざまな化学反応が進む。"},
{id:"nucleus",name:"核",detail:"DNAを含み、細胞の働きや遺伝情報の保持に関わる。"},
{id:"mitochondria",name:"ミトコンドリア",detail:"細胞呼吸に関わり、ATPをつくる反応の多くが進む。内膜にはひだがある。"},
{id:"rough-er",name:"粗面小胞体",detail:"表面にリボソームが付着し、タンパク質の合成や加工に関わる。"},
{id:"smooth-er",name:"滑面小胞体",detail:"脂質の合成やカルシウムの貯蔵などに関わる。"},
{id:"golgi",name:"ゴルジ体",detail:"物質を加工・仕分けし、小胞に包んで送り出す働きに関わる。"},
{id:"ribosome",name:"リボソーム",detail:"タンパク質を合成する場所。細胞質中や粗面小胞体上にある。"},
{id:"lysosome",name:"リソソーム",detail:"酵素を含み、細胞内の物質の分解・再利用に関わる。"}];
export const kidneyRoute=[
["blood","腎動脈から血液が入る","血液は細い血管へ分かれ、糸球体へ向かう。"],
["filter","糸球体でろ過","水や小さな溶質などがろ過され、ボーマン嚢へ入る。"],
["reabsorb","尿細管で再吸収","水や必要な物質の多くが毛細血管へ戻る。"],
["secrete","尿細管への分泌","一部の物質が血液側から尿細管へ移される。"],
["collect","集合管へ集まる","調整された液が集合管へ集まる。"],
["out","尿管から膀胱へ","尿は腎盂から尿管を通って膀胱へ運ばれる。"]];
export const parts=id=>id==="kidney"?kidneyParts:cellParts;
export const initial=id=>({id,stage:"overview",selected:null,exploded:false,step:0,revealed:false});
export function transition(s,a){if(!a||typeof a!=="object")return s;switch(a.type){
case "reset":return initial(s.id);
case "stage":return s.id==="kidney"&&["overview","nephron","flow"].includes(a.value)?{...s,stage:a.value,selected:null,step:0,revealed:false}:s;
case "select":return parts(s.id).some(p=>p.id===a.value)?{...s,selected:a.value,revealed:false}:s;
case "explode":return s.id==="cell"&&typeof a.value==="boolean"?{...s,exploded:a.value}:s;
case "step":return s.id==="kidney"&&Number.isInteger(a.value)&&a.value>=0&&a.value<kidneyRoute.length?{...s,step:a.value,revealed:false}:s;
case "explain":return (s.selected!==null)||(s.id==="kidney"&&s.stage==="flow")?{...s,revealed:true}:s;
default:return s;}}
export const chosen=s=>parts(s.id).find(p=>p.id===s.selected)||null;
