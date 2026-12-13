const p=(id,name,detail,x,kind)=>({id,name,detail,x,kind});
export const LESSONS={
nerve:{title:"神経細胞と信号の伝わり方",art:"assets/art/atlas-nerve-neuron.webp",parts:[
p("dendrite","樹状突起","ほかの細胞からの信号を受け取る枝分かれ。",-1.1,"branches"),
p("soma","細胞体","核などを含む神経細胞の中心部分。",-.15,"soma"),
p("nucleus","核","細胞体の中にあり、DNAを含む。",-.15,"nucleus"),
p("axon","軸索","信号を細胞体から離れた場所へ伝える長い突起。",1,"axon"),
p("myelin","髄鞘","一部の軸索を包み、信号伝導を助ける。",1.2,"myelin"),
p("terminal","軸索末端","次の細胞との接続部へ信号を伝える。",2.2,"terminal"),
p("synapse","シナプス","神経伝達物質などを介して次の細胞へ情報を渡す接続部。",2.65,"synapse")],
route:[["dendrite","樹状突起で信号を受け取る"],["soma","細胞体で情報をまとめる"],["axon","軸索に沿って活動電位が伝わる"],["terminal","軸索末端に到達する"],["synapse","シナプスで次の細胞へ伝える"]],
note:"信号の向きを示す模式模型。実際の細胞の形や信号の速度・波形・イオン流を再現しません。"},
eye:{title:"目の内部と光の通り道",art:"assets/art/atlas-sense-eye.webp",parts:[
p("cornea","角膜","光が最初に通る透明な部分。光を屈折させる。",-1.2,"cornea"),
p("pupil","瞳孔","虹彩の中央にある光の通り道。",-.75,"pupil"),
p("iris","虹彩","瞳孔の大きさを調節する。",-.8,"iris"),
p("lens","水晶体","厚さを変えて光の焦点を調節する。",-.1,"lens"),
p("retina","網膜","光を受け取る視細胞などを含む。",.65,"retina"),
p("optic","視神経","網膜で生じた情報を脳へ伝える。",1.25,"axon")],
route:[["cornea","角膜を通る"],["pupil","瞳孔を通る"],["lens","水晶体で屈折する"],["retina","網膜の視細胞が光を受け取る"],["optic","視神経を通って脳へ向かう"]],
note:"眼球前後方向の模式断面。網膜内の複数の細胞層や光学特性を計算する模型ではありません。"},
ear:{title:"耳の内部と音の通り道",art:"assets/art/atlas-sense-ear.webp",parts:[
p("pinna","耳介","音を集めて外耳道へ導く。",-1.4,"pinna"),
p("canal","外耳道","音の振動を鼓膜へ導く。",-.95,"canal"),
p("tympanum","鼓膜","音の波を振動に変える。",-.45,"tympanum"),
p("ossicles","耳小骨","つち骨・きぬた骨・あぶみ骨が振動を伝える。",-.05,"ossicles"),
p("cochlea","蝸牛","内部の液体の動きが有毛細胞を刺激し、神経信号へ変換される。",.65,"cochlea"),
p("vestibule","前庭・半規管","頭の傾きや回転など平衡感覚に関わる。",.75,"vestibule"),
p("auditory","聴神経","内耳から脳幹へ情報を伝える。",1.35,"axon")],
route:[["pinna","耳介が音を集める"],["canal","外耳道を進む"],["tympanum","鼓膜が振動する"],["ossicles","耳小骨が振動を伝える"],["cochlea","蝸牛で振動が神経信号に変わる"],["auditory","聴神経を通って脳幹へ向かう"]],
note:"音の通り道の模式断面。音波・蝸牛内の液体振動は物理計算しません。前庭・半規管は聴覚ではなく平衡感覚に関わります。"}
};
export const IMMUNE={title:"免疫細胞の連携（2D観察）",art:"assets/art/atlas-immune-macrophage.webp",parts:[
p("neutrophil","好中球","感染部位へ集まり、細菌などを取り込む。",0,"cell"),
p("macrophage","マクロファージ","異物や不要な細胞を取り込み分解し、情報伝達にも関わる。",0,"cell"),
p("dendritic","樹状細胞","抗原の情報をT細胞へ提示し、獲得免疫の開始を助ける。",0,"cell"),
p("helper","ヘルパーT細胞","他の免疫細胞の働きを調節し、B細胞の応答を助ける場合がある。",0,"cell"),
p("plasma","形質細胞","B細胞から分化し、抗体を分泌する。",0,"cell"),
p("antibody","抗体","特定の抗原に結合し、他の免疫反応を助ける。",0,"cell")],
route:[["neutrophil","自然免疫の細胞が素早く対応する"],["macrophage","マクロファージが異物を取り込む"],["dendritic","樹状細胞が抗原情報を提示する"],["helper","ヘルパーT細胞が応答を調節する"],["plasma","一部のB細胞が形質細胞へ分化する"],["antibody","形質細胞が抗体を分泌する"]],
note:"自然免疫と獲得免疫の連携の一例です。すべての感染で全細胞がこの順に必ず働くわけではありません。"};
export const getLesson=id=>id==="immune"?IMMUNE:(Object.hasOwn(LESSONS,id)?LESSONS[id]:null);
export const initial=id=>({id,selected:null,step:0,revealed:false});
export function transition(s,a){const l=getLesson(s.id);if(!l||!a)return s;switch(a.type){
case "reset":return initial(s.id);
case "select":return l.parts.some(x=>x.id===a.value)?{...s,selected:a.value,revealed:false}:s;
case "step":return Number.isInteger(a.value)&&a.value>=0&&a.value<l.route.length?{...s,step:a.value,selected:l.route[a.value][0],revealed:false}:s;
case "explain":return s.selected?{...s,revealed:true}:s;
default:return s;}}
export const selected=s=>getLesson(s.id)?.parts.find(p=>p.id===s.selected)||null;
