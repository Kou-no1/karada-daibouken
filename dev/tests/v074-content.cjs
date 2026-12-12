/* Independent educational drafts. All content requires final scientific review. */
(function(root){
const sources={DIG:{name:'NIH NIDDK — Your Digestive System & How it Works',url:'https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works'},RESP:{name:'NIH NHLBI — How the Lungs Work',url:'https://www.nhlbi.nih.gov/health/lungs'},CIRC:{name:'NIH NHLBI — How the Heart Works: Blood Flow',url:'https://www.nhlbi.nih.gov/health/heart/blood-flow'},KID:{name:'NIH NIDDK — Your Kidneys & How They Work',url:'https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work'},ANAT:{name:'OpenStax — Anatomy and Physiology 2e (facts only)',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/1-introduction'},MEXT:{name:'文部科学省 小学校学習指導要領解説 理科編',url:'https://www.mext.go.jp/a_menu/shotou/new-cs/1387014.htm'}};
for(const [id,s] of Object.entries(sources)){s.checkedAt=['DIG','RESP','CIRC','KID'].includes(id)?'2026-12-07（公式ページ再確認、個別査読待ち）':'2026-12-07（設計時の参照、実装時の再閲覧未実施）';s.rights='事実参照のみ。文章・図版転載なし';s.reviewStatus='pending';}
const systems={all:'全体',digest:'消化',resp:'呼吸',circ:'循環',ex:'排出・連携'};
// [stable id, name, reading, simple, standard, advanced, source, region, related]
const raw=[
['digest-mouth','口','くち','たべものを かんで、のみこむ じゅんびをする。','歯で食べ物を細かくし、だ液と混ぜる。','だ液のアミラーゼはデンプンの分解を始める。咀嚼で表面積が増える。','DIG','頭部',['digest-esophagus','digest-stomach']],
['digest-esophagus','食道','しょくどう','たべものを いまで はこぶ。','飲み込んだ食べ物を胃に送る。','平滑筋などの協調したぜん動運動で食塊を胃へ送る。','DIG','胸部',['digest-mouth','digest-stomach']],
['digest-stomach','胃','い','たべものを まぜて、こまかくする。','食べ物を胃液と混ぜ、消化を進める。','胃酸とペプシンなどがタンパク質の消化に関与し、内容物を少しずつ小腸へ送る。','DIG','左上腹部',['digest-esophagus','digest-small-intestine']],
['digest-small-intestine','小腸','しょうちょう','たべものから えいようを とりこむ。','消化が進み、養分の多くが吸収される。','柔毛と微絨毛で吸収面積が広い。糖・アミノ酸などは主に血液、長鎖脂質の多くはリンパへ移る。','DIG','腹部',['digest-large-intestine','digest-liver','circ-capillaries']],
['digest-large-intestine','大腸','だいちょう','のこった みずなどを とりこむ。','残った水分などを吸収し、便を形成する。','水・電解質の吸収や腸内細菌の作用があり、内容物を直腸へ送る。','DIG','腹部',['digest-small-intestine','ex-urinary-tract']],
['digest-liver','肝臓','かんぞう','たべものから とった えいようを せいりする。','養分を蓄えたり変化させたりし、胆汁もつくる。','門脈から届く栄養素を代謝・貯蔵する。胆汁を産生するが、食物そのものは通らない。','DIG','右上腹部',['digest-gallbladder','digest-small-intestine']],
['digest-pancreas','すい臓','すいぞう','たべものを こまかくする はたらきを たすける。','すい液を小腸に送り、消化を助ける。','外分泌で消化酵素と重炭酸を供給し、内分泌でインスリンなどを分泌する。','DIG','胃の背側',['digest-small-intestine','digest-stomach']],
['digest-gallbladder','胆のう','たんのう','あぶらの しょうかを たすける しるを ためる。','肝臓でつくられた胆汁をため、小腸へ送る。','胆汁は脂質の乳化を助ける。胆汁自体は消化酵素ではない。','DIG','肝臓の下面',['digest-liver','digest-small-intestine']],
['resp-nose','鼻','はな','くうきを からだに とりこむ いりぐち。','空気を取り入れ、温めたり湿らせたりする。','鼻腔は吸気を加温・加湿し、粘液や線毛などが異物の除去に関与する。','RESP','頭部',['resp-trachea','resp-lungs']],
['resp-trachea','気管','きかん','くうきを はいへ おくる みち。','空気が通り、左右の気管支へ続く。','軟骨が気道を支え、線毛上皮などが粘液を移動させる。','RESP','首〜胸部',['resp-bronchi','resp-lungs']],
['resp-bronchi','気管支','きかんし','くうきの みちが ふたつに わかれる。','気管から分かれ、肺の中でさらに枝分かれする。','気管支から細気管支へ枝分かれし、肺胞に至る。','RESP','胸部',['resp-trachea','resp-alveoli']],
['resp-lungs','肺','はい','くうきから さんそを とりこむ。','酸素を血液に取り入れ、二酸化炭素を出す。','横隔膜などの運動で換気が生じ、肺胞と毛細血管間の拡散でガス交換する。','RESP','胸郭内',['resp-alveoli','circ-heart']],
['resp-alveoli','肺胞','はいほう','はいの なかの ちいさな ふくろ。','空気と血液の間で酸素と二酸化炭素を交換する。','薄い肺胞・毛細血管の壁を通り、分圧差に従って気体が拡散する。','RESP','肺の内部',['resp-lungs','circ-capillaries','circ-rbc']],
['circ-heart','心臓','しんぞう','ちを ぜんしんに おくる ポンプ。','血液を肺や全身へ送り出す。','右心房・右心室は肺循環へ、左心房・左心室は体循環へ血液を送る。','CIRC','胸郭の中央寄り',['circ-arteries','circ-veins','circ-heart-valves']],
['circ-arteries','動脈','どうみゃく','しんぞうから ちが でていく みち。','心臓から出る血液が通る血管。','動脈は血流の方向で定義する。肺動脈には酸素が少ない血液が流れる。','CIRC','全身',['circ-heart','circ-capillaries']],
['circ-veins','静脈','じょうみゃく','ちが しんぞうに もどる みち。','心臓へ戻る血液が通る血管。','静脈は血流の方向で定義する。肺静脈には酸素が多い血液が流れる。','CIRC','全身',['circ-heart','circ-capillaries']],
['circ-capillaries','毛細血管','もうさいけっかん','からだじゅうに ある とても ほそい ちの みち。','血液と組織の間で物質を交換する細い血管。','薄い血管壁を介して酸素・栄養素などが組織へ移り、二酸化炭素などが血液へ移る。','CIRC','全身',['circ-rbc','integrated-cell','resp-alveoli']],
['circ-rbc','赤血球','せっけっきゅう','さんそを はこぶ ちの なかの つぶ。','血液の中で酸素を運ぶ。','ヘモグロビンが酸素と結合し、組織で酸素を放す。通常、赤血球自体は血管内を移動する。','CIRC','血液中',['circ-plasma','circ-capillaries']],
['circ-plasma','血しょう','けっしょう','ちの なかの えきたいの ぶぶん。','養分や不要な物質などを運ぶ血液の液体部分。','水を主成分とし、電解質、タンパク質、栄養素などを含む。','ANAT','血液中',['circ-rbc','ex-kidney']],
['circ-heart-valves','心臓の弁','しんぞうのべん','ちが ぎゃくに もどらない ようにする。','血液の逆流を防ぐしくみ。','房室弁と半月弁は圧力差で開閉し、血流を一方向に保つ。','CIRC','心臓内',['circ-heart','circ-arteries']],
['ex-kidney','腎臓','じんぞう','ちから いらない ものなどを とりのぞく。','血液から不要な物質などを取り除き、尿をつくる。','糸球体でろ過し、尿細管の再吸収・分泌によって水や溶質の量を調整する。','KID','背側の上腹部',['ex-urinary-tract','circ-plasma']],
['ex-urinary-tract','尿路','にょうろ','おしっこを ためて、そとへ だす みち。','腎臓でつくられた尿は尿管、ぼうこう、尿道を経て外へ出る。','尿管のぜん動で尿が膀胱へ運ばれ、蓄尿・排尿が行われる。','KID','背側〜骨盤',['ex-kidney']],
['integrated-cell','細胞','さいぼう','からだを つくる ちいさな つぶ。','細胞は養分や酸素を利用して生命活動を行う。','多くの細胞は栄養素を酸化しATPを得る。酸素は電子伝達系などで利用される。','ANAT','全身',['circ-capillaries','digest-small-intestine','resp-alveoli']],
['integrated-systems','器官の連携','きかんのれんけい','からだの いろいろな ばしょが たすけあう。','消化、呼吸、循環、排出は互いに関係して生命を維持する。','栄養素・気体・老廃物の輸送と、器官ごとの調節が体内環境の維持に関与する。','ANAT','全身',['circ-heart','digest-small-intestine','resp-lungs','ex-kidney']]
];
const organs=raw.map(([id,name,reading,...r])=>({id,name,reading,system:id.startsWith('integrated')?'ex':id.split('-')[0],levels:r.slice(0,3),sourceIds:[r[3]],region:r[4],relatedIds:r[5],version:1,reviewStatus:'pending'}));
const node=(id,name,text,organId,extra={})=>({id,name,text,organId,...extra});
const food=[node('mouth','口','歯でかみ、だ液と混ぜる。','digest-mouth'),node('esophagus','食道','ぜん動で胃へ進む。','digest-esophagus'),node('stomach','胃','胃液と混ぜて消化が進む。','digest-stomach'),node('small','小腸','養分は血液やリンパへ。食物の残りは大腸へ進む。','digest-small-intestine',{branch:'吸収された物質は別の経路へ。食べ物そのものが血管に入るわけではない。'}),node('large','大腸','残りの水分などを吸収する。','digest-large-intestine'),node('rectum','直腸','便を一時的にためる。','digest-large-intestine'),node('anus','肛門','便を体外へ出す。','digest-large-intestine')];
const blood=[node('tissue','全身の毛細血管','組織へ酸素を渡す。赤血球は血管内にいる。','circ-capillaries',{oxygen:'exchange'}),node('veins','体静脈','心臓に戻る方向へ進む。','circ-veins',{oxygen:'low'}),node('vena','大静脈','全身から戻った血液が右心房へ向かう。','circ-veins',{oxygen:'low'}),node('ra','右心房','全身からの血液を受け取る。','circ-heart',{oxygen:'low'}),node('rv','右心室','肺へ血液を送り出す。','circ-heart',{oxygen:'low'}),node('pa','肺動脈','酸素が少ない血液を肺へ運ぶ。','circ-arteries',{oxygen:'low'}),node('lungcap','肺の毛細血管','酸素を受け取り、二酸化炭素を肺胞へ渡す。','resp-alveoli',{oxygen:'exchange'}),node('pv','肺静脈','酸素が多い血液を心臓へ戻す。','circ-veins',{oxygen:'high'}),node('la','左心房','肺からの血液を受け取る。','circ-heart',{oxygen:'high'}),node('lv','左心室','全身へ血液を送り出す。','circ-heart',{oxygen:'high'}),node('aorta','大動脈','全身に向かう血液の太い通り道。','circ-arteries',{oxygen:'high'}),node('arteries','体動脈','各組織の毛細血管へ進む。','circ-arteries',{oxygen:'high'})];
const oxygen=[node('nose','鼻または口','空気を吸い込む。','resp-nose'),node('trachea','気管','空気が肺へ向かう。','resp-trachea'),node('bronchi','気管支・細気管支','枝分かれした気道を通る。','resp-bronchi'),node('alveoli','肺胞','酸素が肺胞から血液へ移る。二酸化炭素は逆向き。','resp-alveoli'),node('lungcap','肺の毛細血管','酸素の多くがヘモグロビンと結合する。','circ-rbc'),node('cell','全身の細胞','肺静脈→左心房→左心室→大動脈→体動脈→毛細血管を経て酸素が組織へ移る。','integrated-cell')];
const journeys=[{id:'food',name:'食べ物の旅',icon:'食',subtitle:'口から小腸、そして体の外へ',token:'food',nodes:food,cycle:false,sourceIds:['DIG']},{id:'blood',name:'赤血球の旅',icon:'血',subtitle:'心臓と肺を通って全身へ',token:'rbc',nodes:blood,cycle:true,sourceIds:['CIRC','RESP']},{id:'oxygen',name:'酸素の旅',icon:'O₂',subtitle:'空気の中から細胞まで',token:'oxygen',nodes:oxygen,cycle:false,sourceIds:['RESP','CIRC','ANAT']}].map(j=>({...j,edges:j.nodes.flatMap((n,i)=>i<j.nodes.length-1||j.cycle?[{from:n.id,to:j.nodes[(i+1)%j.nodes.length].id,kind:j.token==='rbc'?'blood':j.token==='food'?'digestive':'oxygen-transfer'}]:[]),version:1,reviewStatus:'pending'}));
// Three reading levels on every observation point, identical underlying routes.
const easyJourney={food:['たべものを かんで、だえきと まぜる。','たべものが いへ うごく。','いの なかで まぜられる。','えいようは ちなどに とりこまれる。のこりは つぎへ。','のこった みずなどを とりこむ。','べんを ためる。','べんを からだの そとへ だす。'],blood:['さんそを からだに わたす。あかい つぶは ちの みちの なか。','ちが しんぞうへ もどる。','おおきな ちの みちを とおる。','しんぞうの みぎがわに はいる。','はいへ ちを おくりだす。','はいへ ちが うごく。','くうきから さんそを うけとる。','はいから しんぞうに もどる。','しんぞうの ひだりがわに はいる。','ぜんしんへ ちを おくりだす。','ふとい ちの みちへ すすむ。','からだじゅうの ほそい ちの みちへ。'],oxygen:['はなや くちから くうきが はいる。','くうきの みちを すすむ。','えだわかれした みちを すすむ。','さんそが くうきから ちへ うつる。','さんそが あかい つぶなどに はこばれる。','ちが さんそを とどけ、からだの ちいさな つぶが つかう。']};
const advancedJourney={food:['咀嚼による物理的な分解と、だ液アミラーゼによるデンプンの消化が始まる。','嚥下後、食道のぜん動運動で食塊が胃へ進む。','胃酸・ペプシンによるタンパク質の消化が進み、内容物が小腸へ送られる。','消化酵素と胆汁などが働き、糖・アミノ酸などは主に門脈を経て肝臓へ、長鎖脂質の多くはリンパへ。','水分や電解質の吸収、腸内細菌の作用などを経て便が形成される。','直腸に便がたまる。','肛門を通って便を排出する。尿の生成とは別の過程。'],blood:['毛細血管の壁を介して組織と物質交換を行う。赤血球は通常、血管内にとどまる。','体静脈は全身から心臓へ向かう血管。','上・下大静脈などを通り右心房へ還流する。','右心房から三尖弁を通って右心室へ。','右心室は肺動脈弁を通じて肺動脈へ駆出する。','肺動脈は心臓から出る動脈だが、酸素の少ない血液が流れる。','肺胞から酸素が血液へ拡散し、二酸化炭素は血液から肺胞へ拡散する。','肺静脈は酸素の多い血液を左心房へ運ぶ。','左心房から僧帽弁を通って左心室へ。','左心室は大動脈弁を通じて大動脈へ駆出する。','大動脈から分岐した血管が全身の各領域へ血液を送る。','各組織の動脈から細動脈、毛細血管へ。全臓器を直列に巡るわけではない。'],oxygen:['鼻腔または口腔から吸気が入り、咽頭・喉頭などを経る。','気管を通って左右の主気管支へ。','気管支・細気管支を経て肺胞へ至る代表経路。','肺胞の酸素は分圧差に従って毛細血管側へ拡散する。二酸化炭素は逆向き。','酸素の大部分は赤血球内のヘモグロビンと結合し、血液によって運ばれる。','肺静脈→左心房→左心室→大動脈→体動脈→毛細血管を経て組織へ拡散。多くの細胞は細胞呼吸で酸素を利用する。']};
for(const j of journeys)j.nodes.forEach((n,i)=>{n.levels=[easyJourney[j.id][i],n.text,advancedJourney[j.id][i]];});
const goals={D1:'消化管の順序',D2:'消化と消化液',D3:'吸収と便',R1:'空気の経路',R2:'肺と横隔膜',R3:'ガス交換',C1:'心臓と循環',C2:'動脈と静脈',C3:'血液の役割',I1:'腎臓と尿',I2:'酸素と養分',I3:'器官の連携'};
const labs=[{id:'breath',name:'肺がふくらむしくみ',goal:'R2',question:'横隔膜が下がると、肺はどうなる？',choices:['ふくらむ','ちぢむ'],answer:0,states:['息を吸う','息を吐く'],explanation:'吸気では横隔膜が収縮して下がり、胸腔が広がる。肺が膨らみ、空気が入る。呼気では横隔膜がゆるみ、胸腔が小さくなる（安静時の模式モデル）。',assumptions:'胸郭と横隔膜の動きによる定性的な換気モデル。容積は実測値ではない。',sourceIds:['RESP']},{id:'valve',name:'心臓ポンプ実験',goal:'C1',question:'心室が血液を送り出すとき、どちらの弁が開く？',choices:['心室への入口','心室からの出口'],answer:1,states:['心室の収縮・駆出','心室の弛緩・充満'],explanation:'圧力差により駆出時は出口弁が開き、充満時は入口弁が開く。弁は逆流を防ぐ。実際には両方閉じる時期もある。',assumptions:'1つの心室を模式化。駆出と充満だけを比較する。実際の心周期すべてを再現しない。',sourceIds:['CIRC']},{id:'absorb',name:'小腸の柔毛実験',goal:'D3',question:'同じ横幅なら、どちらの断面の線が長い？',choices:['平らな面','折り曲げた面'],answer:1,states:['平らな面','折り曲げた面'],explanation:'同じ横幅でも凹凸があると断面の線が長くなる。小腸の柔毛などは表面積を増やす。これは線の長さの比較で、実際の吸収量や速さではない。',assumptions:'横幅6、折れ線は幅1・高さ1を6区間。長さの単位なし。断面長の比であり表面積の実測ではない。',sourceIds:['DIG']}];
// Six authored questions per system and level; fixed correct IDs, no AI grading.
// [objective, type, stem, answer (first option or correct sequence), distractors, explanation, linked organ]
const qbank=[
// Lv1
[
['D1','mc','たべものを さいしょに いれる ところは？','口',['肺','心臓'],'口から食べ物を取り入れる。','digest-mouth'],
['D2','mc','たべものを かむ ときに つかうのは？','歯',['肺','腎臓'],'歯で食べ物を細かくする。','digest-mouth'],
['D3','mc','えいようを たくさん とりこむ ところは？','小腸',['気管','鼻'],'小腸は養分の多くを吸収する。','digest-small-intestine'],
['D1','order','たべものの みちを ならべよう。',['口','食道','胃','小腸'],[],'口から食道、胃、小腸へ進む。','digest-esophagus'],
['D3','order','胃の あとを ならべよう。',['胃','小腸','大腸'],[],'胃から小腸、大腸へ進む。','digest-large-intestine'],
['D2','loc','図を みて 胃を さがそう。','digest-stomach',['digest-liver','digest-mouth'],'胃は主に体の左上腹部にある。','digest-stomach'],
['R1','mc','くうきを とりこむ いりぐちは？','鼻や口',['胃','小腸'],'空気は鼻や口から入る。','resp-nose'],
['R2','mc','いきを すう とき、ふくらむのは？','肺',['胃','大腸'],'息を吸うと肺が膨らむ。','resp-lungs'],
['R3','mc','はいで とりこむ きたいは？','酸素',['でんぷん','食塩'],'肺で酸素が血液に入る。','resp-alveoli'],
['R1','order','くうきの みちを ならべよう。',['鼻','気管','気管支','肺胞'],[],'鼻から入った空気は気管・気管支などを通り肺胞へ。','resp-trachea'],
['R2','loc','図で 肺を さがそう。','resp-lungs',['resp-nose','digest-stomach'],'肺は胸の中にある。','resp-lungs'],
['R3','compare','いきを はくとき そとに だす きたいの ひとつは？','二酸化炭素',['でんぷん','脂肪'],'吐く息には二酸化炭素が含まれる。','resp-lungs'],
['C1','mc','ちを おしだす ポンプは？','心臓',['胃','小腸'],'心臓が血液を送り出す。','circ-heart'],
['C2','mc','ちが からだじゅうを とおる みちは？','血管',['食道','気管'],'血液は血管内を流れる。','circ-capillaries'],
['C3','mc','さんそを はこぶ ちの なかの つぶは？','赤血球',['歯','骨'],'赤血球は酸素を運ぶ。','circ-rbc'],
['C1','order','はいから ぜんしんへ ちが すすむ じゅんは？',['肺','心臓','全身'],[],'肺から心臓へ戻り全身へ送られる。','circ-heart'],
['C1','order','ぜんしんから はいへ すすむ じゅんは？',['全身','心臓','肺'],[],'全身から戻った血液は心臓から肺へ。','circ-heart'],
['C1','loc','図で 心臓を さがそう。','circ-heart',['resp-lungs','digest-stomach'],'心臓は胸の中央寄りにある。','circ-heart'],
['I1','mc','おしっこを つくる ところは？','腎臓',['肺','口'],'腎臓で尿がつくられる。','ex-kidney'],
['I2','mc','えいようや さんそを とどけるのは？','血液',['食道だけ','歯'],'血液が多くの物質を運ぶ。','integrated-cell'],
['I3','mc','からだの ちいさな つぶを なんという？','細胞',['気管','胃'],'細胞は体の基本的な構成単位。','integrated-cell'],
['I1','order','おしっこの みちを ならべよう。',['腎臓','尿管','ぼうこう','尿道'],[],'腎臓でできた尿は尿管、膀胱、尿道へ。','ex-urinary-tract'],
['I1','loc','図で 腎臓を さがそう。','ex-kidney',['digest-stomach','circ-heart'],'腎臓はおなかの背中側にある。','ex-kidney'],
['I3','compare','食べ物を しょうかする ところと 酸素を とりこむ ところは？','べつの ところが つながって はたらく',['ぜんぶ 同じ ところ','どちらも いらない'],'消化器と呼吸器などが協力する。','integrated-systems']
],
// Lv2
[
['D1','mc','食道の主なはたらきは？','食べ物を胃へ送る',['酸素を運ぶ','尿をつくる'],'食道は飲み込んだ食べ物を胃へ運ぶ。','digest-esophagus'],
['D2','mc','だ液と食べ物を混ぜる器官は？','口',['腎臓','肺胞'],'口で咀嚼し、だ液と混ぜる。','digest-mouth'],
['D3','mc','小腸で吸収された養分は主に何によって運ばれる？','血液やリンパ',['気管の空気','便'],'吸収物は血液やリンパを経て運ばれる。','digest-small-intestine'],
['D1','order','消化管の順に並べよう。',['口','食道','胃','小腸','大腸'],[],'肝臓・すい臓は食べ物の直接の通り道ではない。','digest-small-intestine'],
['D3','order','便の排出につながる経路を並べよう。',['小腸','大腸','直腸','肛門'],[],'小腸から大腸へ残りが進み、便として出る。','digest-large-intestine'],
['D2','loc','胆汁をつくる器官は図のどれ？','digest-liver',['digest-stomach','digest-small-intestine'],'肝臓が胆汁をつくる。','digest-liver'],
['R1','mc','空気が肺の中で枝分かれする通り道は？','気管支',['食道','尿管'],'気管支は肺内で細かく分かれる。','resp-bronchi'],
['R2','mc','吸気で横隔膜はどう動く？','下がる',['上がる','動かない'],'横隔膜の収縮で胸腔が広がる。','resp-lungs'],
['R3','mc','肺胞で酸素はどちらへ移動する？','肺胞から血液へ',['血液から肺胞だけへ','胃から肺胞へ'],'肺胞から血液へ酸素が移る。','resp-alveoli'],
['R1','order','鼻から肺胞までの代表経路は？',['鼻','気管','気管支','肺胞'],[],'空気の経路を模式化した順序。','resp-trachea'],
['R2','loc','胸郭内で空気を取り入れる器官は？','resp-lungs',['circ-heart','digest-liver'],'肺は胸郭内にある。','resp-lungs'],
['R3','compare','肺を通る前と後を比べ、肺を出る血液に多いものは？','酸素',['便','消化酵素'],'肺で酸素が血液に移る。','resp-alveoli'],
['C1','mc','血液を肺や全身に送り出す器官は？','心臓',['肝臓','胃'],'心臓がポンプとして働く。','circ-heart'],
['C2','mc','心臓から出る血液が通る血管は？','動脈',['静脈','食道'],'動脈は心臓から出る方向。','circ-arteries'],
['C3','mc','赤血球の主な役割は？','酸素を運ぶ',['尿をつくる','食べ物をかむ'],'赤血球は酸素輸送を担う。','circ-rbc'],
['C1','order','肺を出て全身へ行く血液の順序は？',['肺','心臓','全身'],[],'肺から心臓に戻り、全身へ送られる。','circ-heart'],
['C2','order','体循環の代表経路を並べよう。',['心臓から出る','動脈','毛細血管','静脈','心臓へ戻る'],[],'血液は心臓から出て心臓に戻る。','circ-capillaries'],
['C1','loc','血液を送り出すポンプを図で選ぼう。','circ-heart',['resp-lungs','ex-kidney'],'心臓は胸郭内にある。','circ-heart'],
['I1','mc','血液から不要な物質などを取り除き尿をつくるのは？','腎臓',['胃','肺胞'],'腎臓で尿がつくられる。','ex-kidney'],
['I2','mc','養分と酸素を利用して生命活動を行うのは？','細胞',['歯だけ','食道だけ'],'細胞は生命活動を行う。','integrated-cell'],
['I3','mc','食べ物の残りが便として出ることと尿の生成は？','別のしくみ',['同じしくみ','どちらも肺で行う'],'消化管からの便排出と尿の生成は別。','ex-urinary-tract'],
['I1','order','尿の移動順序は？',['腎臓','尿管','ぼうこう','尿道'],[],'尿は腎臓から尿管、膀胱、尿道へ。','ex-urinary-tract'],
['I1','loc','尿をつくる器官を図で選ぼう。','ex-kidney',['digest-liver','circ-heart'],'腎臓は背側の上腹部。','ex-kidney'],
['I3','compare','小腸と肺の役割を比べると？','小腸は養分、肺は酸素の取り入れに関係する',['両方とも尿をつくる','両方とも食物をかむ'],'両方の働きは循環によって全身とつながる。','integrated-systems']
],
// Lv3
[
['D2','mc','だ液のアミラーゼが分解を始める主な物質は？','デンプン',['タンパク質','脂肪'],'アミラーゼはデンプンの分解に関与する。','digest-mouth'],
['D2','mc','胆汁の役割として適切なのは？','脂質の乳化を助ける',['タンパク質を分解する酵素そのもの','酸素を運ぶ'],'胆汁は消化酵素ではなく乳化を助ける。','digest-gallbladder'],
['D3','mc','長鎖脂質の多くは吸収後、まず主にどこへ？','リンパ管',['気管','尿管'],'長鎖脂質の多くはリンパを経由する。','digest-small-intestine'],
['D1','order','消化管の代表経路を並べよう。',['口','食道','胃','小腸','大腸','直腸'],[],'口から消化管を通り直腸へ。','digest-large-intestine'],
['D3','order','水溶性栄養素の代表的な吸収後の経路は？',['小腸の上皮','毛細血管','門脈','肝臓'],[],'糖やアミノ酸などは主に門脈を経由する。','digest-liver'],
['D2','loc','すい液をつくる器官を選ぼう（図は背側を含む模式図）。','digest-pancreas',['digest-liver','digest-stomach'],'すい臓は胃の背側にある。','digest-pancreas'],
['R1','mc','肺胞へ続く気道の細かな枝は？','細気管支',['尿細管','食道'],'気道が枝分かれして肺胞へ至る。','resp-bronchi'],
['R2','mc','安静時の吸気に伴う胸腔容積は？','増える',['減る','一定'],'吸気では横隔膜の収縮などで胸腔が広がる。','resp-lungs'],
['R3','mc','肺胞と血液間のガス交換を起こす主なしくみは？','分圧差に従う拡散',['ぜん動運動','ろ過だけ'],'気体は分圧差に従って拡散する。','resp-alveoli'],
['R1','order','吸気の経路（代表）を並べよう。',['鼻腔','気管','気管支','細気管支','肺胞'],[],'実際には咽頭・喉頭なども通る。','resp-trachea'],
['R2','loc','横隔膜の動きによって換気される器官は？','resp-lungs',['digest-liver','ex-kidney'],'胸腔の容積変化が肺の換気に関係する。','resp-lungs'],
['R3','compare','肺胞の酸素分圧が静脈血より高い場合、酸素の正味の移動は？','肺胞から血液へ',['血液から肺胞へ','必ず移動しない'],'分圧差によって酸素が血液へ拡散する。','resp-alveoli'],
['C1','mc','右心室が駆出するとき血液は主にどこへ？','肺動脈',['大動脈','肺静脈'],'右心室は肺動脈へ血液を送る。','circ-heart'],
['C2','mc','酸素の多い血液が肺から心臓に戻る血管は？','肺静脈',['肺動脈','大静脈'],'動静脈の定義は酸素量ではなく方向。','circ-veins'],
['C3','mc','酸素と結合する赤血球中のタンパク質は？','ヘモグロビン',['アミラーゼ','ペプシン'],'ヘモグロビンは酸素と結合する。','circ-rbc'],
['C1','order','肺循環の順序は？',['右心室','肺動脈','肺毛細血管','肺静脈','左心房'],[],'右心室から肺を経て左心房に戻る。','circ-heart'],
['C2','order','体循環の代表経路は？',['左心室','大動脈','体動脈','毛細血管','体静脈','右心房'],[],'途中に大静脈なども含む代表経路。','circ-arteries'],
['C1','loc','房室弁や半月弁がある器官は？','circ-heart',['resp-lungs','ex-kidney'],'弁は血液の逆流を防ぐ。','circ-heart'],
['I1','mc','腎臓で血液のろ過が行われる主な部位は？','糸球体',['肺胞','柔毛'],'糸球体でろ過され、尿細管で調整される。','ex-kidney'],
['I2','mc','多くの細胞で酸素が利用される仕組みは？','細胞呼吸',['胆汁の乳化','咀嚼'],'細胞呼吸で栄養素から利用可能なエネルギーを得る。','integrated-cell'],
['I3','mc','組織と血液の間で二酸化炭素の正味の移動は？','組織から血液へ',['血液から組織へだけ','食道へ直接'],'組織で生じた二酸化炭素は血液へ移る。','circ-capillaries'],
['I1','order','尿の代表経路は？',['腎臓','尿管','膀胱','尿道'],[],'尿は腎臓から膀胱を経て外へ。','ex-urinary-tract'],
['I1','loc','糸球体・尿細管がある器官は？','ex-kidney',['digest-liver','resp-lungs'],'腎臓のネフロンはろ過・再吸収などに関わる。','ex-kidney'],
['I3','compare','同じ横幅の平らな線と凹凸のある線を比較する。モデルから言えることは？','凹凸は断面の線を長くできる',['実際の吸収量が正確に分かる','実際の吸収時間が必ず半分になる'],'断面長は表面積・吸収量の実測ではない。','digest-small-intestine']
]];
const questions=qbank.flatMap((rows,li)=>rows.map(([objectiveId,type,stem,answer,others,explanation,organId],i)=>({id:`Q-L${li+1}-${String(i+1).padStart(2,'0')}`,level:li+1,objectiveId,type,stem,answer,choices:type==='order'?[...answer]:[answer,...others],explanation,hint:organs.find(o=>o.id===organId).levels[li],organId,sourceIds:organs.find(o=>o.id===organId).sourceIds,contentVersion:1,reviewStatus:'pending'})));
// Phase 2A: additive IDs; existing content and save schema remain unchanged.
Object.assign(sources,{"BONE":{"name":"OpenStax — Anatomy and Physiology 2e, 6.1 Functions of the Skeletal System","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/6-1-the-functions-of-the-skeletal-system","checkedAt":"2026-12-07（事実参照・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"AXIAL":{"name":"OpenStax — Anatomy and Physiology 2e, 7.1 Divisions of the Skeletal System","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/7-1-divisions-of-the-skeletal-system","checkedAt":"2026-12-07（事実参照・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"MUSCLE":{"name":"OpenStax — Anatomy and Physiology 2e, 11.1 Interactions of Skeletal Muscles","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/11-1-interactions-of-skeletal-muscles-their-fascicle-arrangement-and-their-lever-systems","checkedAt":"2026-12-07（事実参照・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"ARM":{"name":"OpenStax — Anatomy and Physiology 2e, 11.5 Muscles of the Pectoral Girdle and Upper Limbs","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs","checkedAt":"2026-12-07（事実参照・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"LEG":{"name":"OpenStax — Anatomy and Physiology 2e, 11.6 Appendicular Muscles of the Pelvic Girdle and Lower Limbs","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs","checkedAt":"2026-12-07（事実参照・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"}});
Object.assign(systems,{bone:'骨格',muscle:'筋肉'});
Object.assign(goals,{B1:'骨の位置と働き',B2:'骨と関節',M1:'筋肉と関節運動',M2:'筋肉の力の伝達'});
organs.push(...[{"id":"bone-skull","name":"頭蓋骨","reading":"ずがいこつ","system":"bone","levels":["あたまの ほね。のうを まもる。","頭の骨が脳を包み、顔の形を支える。","頭蓋骨は脳を囲む骨と顔面の骨などからなる。"],"region":"頭部","sourceIds":["AXIAL"],"relatedIds":["bone-spine","bone-ribs"],"version":1,"reviewStatus":"pending"},{"id":"bone-spine","name":"背骨","reading":"せぼね","system":"bone","levels":["ちいさな ほねが つながって、からだを ささえる。","椎骨が連なって頭や体を支え、脊髄を守る。","脊柱は椎骨と仙骨・尾骨などからなる。椎間板などが荷重を分散し、動きを許す。"],"region":"首から腰・骨盤","sourceIds":["AXIAL","BONE"],"relatedIds":["bone-skull","bone-ribs"],"version":1,"reviewStatus":"pending"},{"id":"bone-ribs","name":"肋骨","reading":"ろっこつ","system":"bone","levels":["むねの ほね。しんぞうや はいを まもる。","肋骨は胸郭をつくり、肺や心臓を守る。","肋骨は胸椎や胸骨などと胸郭を形成する。呼吸時には胸郭の動きにも関わる。"],"region":"胸部","sourceIds":["AXIAL","BONE"],"relatedIds":["resp-lungs","circ-heart"],"version":1,"reviewStatus":"pending"},{"id":"bone-femur","name":"大腿骨","reading":"だいたいこつ","system":"bone","levels":["ふとももの なかに ある ながい ほね。","太ももの骨。股関節と膝関節の間にあり、体を支える。","大腿骨は長骨の一つで、筋の力を伝えて股関節や膝関節の運動に関わる。"],"region":"太もも","sourceIds":["BONE"],"relatedIds":["muscle-quadriceps","muscle-tendon"],"version":1,"reviewStatus":"pending"},{"id":"bone-elbow","name":"肘関節","reading":"ひじかんせつ","system":"bone","levels":["うでを まげたり のばしたりする つなぎめ。","上腕骨と前腕の骨（橈骨・尺骨）がつながる。","肘複合体では上腕骨・橈骨・尺骨が関節を形成し、屈曲・伸展などを可能にする。"],"region":"肘","sourceIds":["ARM","MUSCLE"],"relatedIds":["muscle-biceps","muscle-triceps","muscle-tendon"],"version":1,"reviewStatus":"pending"},{"id":"muscle-biceps","name":"上腕二頭筋","reading":"じょうわんにとうきん","system":"muscle","levels":["うでの まえがわ。ひじを まげる はたらきが ある。","上腕の前側にあり、肘を曲げるときに働く筋肉の一つ。","上腕二頭筋は肘の屈曲と前腕の回外などに関わる。上腕筋や腕橈骨筋も屈曲を助ける。"],"region":"上腕の前側","sourceIds":["ARM"],"relatedIds":["bone-elbow","muscle-triceps","muscle-tendon"],"version":1,"reviewStatus":"pending"},{"id":"muscle-triceps","name":"上腕三頭筋","reading":"じょうわんさんとうきん","system":"muscle","levels":["うでの うしろがわ。ひじを のばす はたらきが ある。","上腕の後ろ側にあり、肘を伸ばす主な筋肉。","上腕三頭筋は肘関節の伸展に関わる。屈曲筋と拮抗し、動作によって同時に活動することもある。"],"region":"上腕の後ろ側（正面図では見えにくい）","sourceIds":["ARM","MUSCLE"],"relatedIds":["bone-elbow","muscle-biceps","muscle-tendon"],"version":1,"reviewStatus":"pending"},{"id":"muscle-quadriceps","name":"大腿四頭筋","reading":"だいたいしとうきん","system":"muscle","levels":["ふとももの まえ。ひざを のばす はたらきが ある。","太ももの前側の筋群。膝を伸ばす働きがある。","大腿四頭筋は4つの筋からなり、主に膝の伸展を担う。大腿直筋は股関節の屈曲にも関わる。"],"region":"太ももの前側","sourceIds":["LEG","MUSCLE"],"relatedIds":["bone-femur","muscle-tendon"],"version":1,"reviewStatus":"pending"},{"id":"muscle-tendon","name":"腱","reading":"けん","system":"muscle","levels":["きんにくと ほねを つなぎ、ちからを つたえる。","筋肉の力を骨へ伝える丈夫な組織。","腱は主にコラーゲンからなる結合組織で、筋の張力を骨などへ伝える。靭帯とは役割が異なる。"],"region":"筋肉と骨のつなぎ目など","sourceIds":["MUSCLE","ARM"],"relatedIds":["bone-elbow","muscle-biceps","muscle-quadriceps"],"version":1,"reviewStatus":"pending"}]);
questions.push(...[{"id":"Q-MOTION-L1-01","level":1,"objectiveId":"B1","type":"mc","stem":"のうを まもる あたまの ほねは？","answer":"頭蓋骨","choices":["頭蓋骨","大腿骨","肋骨"],"explanation":"頭蓋骨が脳を包む。","hint":"あたまの ほね。のうを まもる。","organId":"bone-skull","sourceIds":["AXIAL"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L1-02","level":1,"objectiveId":"B1","type":"mc","stem":"むねの なかの はいや しんぞうを まもる ほねは？","answer":"肋骨","choices":["肋骨","指の骨","大腿骨"],"explanation":"肋骨は胸の器官を守る。","hint":"むねの ほね。しんぞうや はいを まもる。","organId":"bone-ribs","sourceIds":["AXIAL","BONE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L1-03","level":1,"objectiveId":"B2","type":"mc","stem":"うでが まがる つなぎめは？","answer":"肘関節","choices":["肘関節","頭蓋骨","胃"],"explanation":"肘関節で上腕と前腕が動く。","hint":"うでを まげたり のばしたりする つなぎめ。","organId":"bone-elbow","sourceIds":["ARM","MUSCLE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L1-04","level":1,"objectiveId":"M1","type":"mc","stem":"ひじを まげるとき、おもに はたらく うでの まえの きんにくは？","answer":"上腕二頭筋","choices":["上腕二頭筋","上腕三頭筋","大腿四頭筋"],"explanation":"上腕二頭筋は肘を曲げる働きがある。","hint":"うでの まえがわ。ひじを まげる はたらきが ある。","organId":"muscle-biceps","sourceIds":["ARM"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L1-05","level":1,"objectiveId":"M1","type":"mc","stem":"ひじを のばす はたらきが ある きんにくは？","answer":"上腕三頭筋","choices":["上腕三頭筋","上腕二頭筋","大腿四頭筋"],"explanation":"上腕三頭筋が肘の伸展に関わる。","hint":"うでの うしろがわ。ひじを のばす はたらきが ある。","organId":"muscle-triceps","sourceIds":["ARM","MUSCLE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L1-06","level":1,"objectiveId":"M2","type":"mc","stem":"きんにくの ちからを ほねに つたえるのは？","answer":"腱","choices":["腱","歯","肺"],"explanation":"腱は筋肉の力を骨へ伝える。","hint":"きんにくと ほねを つなぎ、ちからを つたえる。","organId":"muscle-tendon","sourceIds":["MUSCLE","ARM"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L2-01","level":2,"objectiveId":"B1","type":"mc","stem":"頭や体を支え、脊髄を守るのは？","answer":"背骨","choices":["背骨","肋骨","大腿骨"],"explanation":"背骨は頭と体を支え、脊髄を守る。","hint":"椎骨が連なって頭や体を支え、脊髄を守る。","organId":"bone-spine","sourceIds":["AXIAL","BONE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L2-02","level":2,"objectiveId":"B1","type":"mc","stem":"太ももの長い骨は？","answer":"大腿骨","choices":["大腿骨","頭蓋骨","肋骨"],"explanation":"大腿骨は股関節と膝関節の間にある。","hint":"太ももの骨。股関節と膝関節の間にあり、体を支える。","organId":"bone-femur","sourceIds":["BONE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L2-03","level":2,"objectiveId":"B2","type":"mc","stem":"骨と骨がつながって動くところは？","answer":"関節","choices":["関節","消化管","肺胞"],"explanation":"関節で骨の相対的な動きが起こる。","hint":"上腕骨と前腕の骨（橈骨・尺骨）がつながる。","organId":"bone-elbow","sourceIds":["ARM","MUSCLE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L2-04","level":2,"objectiveId":"M1","type":"mc","stem":"自分の腕を曲げるときに働く上腕の前側の筋肉は？","answer":"上腕二頭筋","choices":["上腕二頭筋","上腕三頭筋","大腿四頭筋"],"explanation":"上腕二頭筋は肘の屈曲に関わる。","hint":"上腕の前側にあり、肘を曲げるときに働く筋肉の一つ。","organId":"muscle-biceps","sourceIds":["ARM"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L2-05","level":2,"objectiveId":"M1","type":"mc","stem":"膝を伸ばす働きがある太ももの前側の筋群は？","answer":"大腿四頭筋","choices":["大腿四頭筋","上腕三頭筋","上腕二頭筋"],"explanation":"大腿四頭筋は主に膝の伸展を担う。","hint":"太ももの前側の筋群。膝を伸ばす働きがある。","organId":"muscle-quadriceps","sourceIds":["LEG","MUSCLE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L2-06","level":2,"objectiveId":"M2","type":"mc","stem":"筋肉が縮むと、骨はどう動く？","answer":"腱を介して骨を引く","choices":["腱を介して骨を引く","筋肉が骨を押して伸ばすだけ","骨が自分で縮む"],"explanation":"筋の収縮による張力が骨へ伝わる。","hint":"筋肉の力を骨へ伝える丈夫な組織。","organId":"muscle-tendon","sourceIds":["MUSCLE","ARM"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L3-01","level":3,"objectiveId":"B1","type":"mc","stem":"大腿骨のような、長さが幅より大きい骨の分類は？","answer":"長骨","choices":["長骨","短骨","扁平骨"],"explanation":"大腿骨は長骨に分類される。","hint":"大腿骨は長骨の一つで、筋の力を伝えて股関節や膝関節の運動に関わる。","organId":"bone-femur","sourceIds":["BONE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L3-02","level":3,"objectiveId":"B2","type":"mc","stem":"肘の屈曲・伸展に関わる骨の組合せは？","answer":"上腕骨・橈骨・尺骨","choices":["上腕骨・橈骨・尺骨","頭蓋骨・肋骨・胸骨","大腿骨・脛骨・腓骨"],"explanation":"肘には上腕骨と前腕の橈骨・尺骨が関わる。","hint":"肘複合体では上腕骨・橈骨・尺骨が関節を形成し、屈曲・伸展などを可能にする。","organId":"bone-elbow","sourceIds":["ARM","MUSCLE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L3-03","level":3,"objectiveId":"M1","type":"mc","stem":"上腕二頭筋は肘の屈曲以外に、どの動きに関わる？","answer":"前腕の回外","choices":["前腕の回外","膝の伸展","足関節の底屈"],"explanation":"上腕二頭筋は前腕の回外にも関わる。","hint":"上腕二頭筋は肘の屈曲と前腕の回外などに関わる。上腕筋や腕橈骨筋も屈曲を助ける。","organId":"muscle-biceps","sourceIds":["ARM"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L3-04","level":3,"objectiveId":"M1","type":"mc","stem":"肘の伸展に主に関わる筋は？","answer":"上腕三頭筋","choices":["上腕三頭筋","上腕二頭筋","大腿四頭筋"],"explanation":"上腕三頭筋が肘の伸展を担う。","hint":"上腕三頭筋は肘関節の伸展に関わる。屈曲筋と拮抗し、動作によって同時に活動することもある。","organId":"muscle-triceps","sourceIds":["ARM","MUSCLE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L3-05","level":3,"objectiveId":"M2","type":"mc","stem":"拮抗筋の働きについて正しいのは？","answer":"動きによっては両方が同時に活動する","choices":["動きによっては両方が同時に活動する","片方は常に完全に活動を止める","筋肉は骨を押す力しか出さない"],"explanation":"実際の動作では関節を安定させる同時収縮も起こる。","hint":"上腕三頭筋は肘関節の伸展に関わる。屈曲筋と拮抗し、動作によって同時に活動することもある。","organId":"muscle-triceps","sourceIds":["ARM","MUSCLE"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L3-06","level":3,"objectiveId":"M2","type":"mc","stem":"腱の主な役割は？","answer":"筋の張力を骨などへ伝える","choices":["筋の張力を骨などへ伝える","神経信号を発生させる","骨髄で血球をつくる"],"explanation":"腱は張力を伝える結合組織。","hint":"腱は主にコラーゲンからなる結合組織で、筋の張力を骨などへ伝える。靭帯とは役割が異なる。","organId":"muscle-tendon","sourceIds":["MUSCLE","ARM"],"contentVersion":1,"reviewStatus":"pending","course":"motion"}]);
labs.push({"id":"elbow","name":"肘を動かすしくみ","goal":"M1","question":"肘を曲げるとき、主に働く上腕の前側の筋肉は？","choices":["上腕二頭筋","上腕三頭筋"],"answer":0,"states":["伸ばす方向","曲げる方向"],"explanation":"肘を自分の力で曲げるときは上腕二頭筋などが収縮し、伸ばすときは上腕三頭筋などが収縮する。筋肉が腱を介して骨を引くことで関節が動く。実際には拮抗筋が同時に活動することもある。","assumptions":"負荷・重力・筋活動の個人差を省いた、肘の曲げ伸ばしの代表的な模式モデル。生成イラストは姿勢の比較用で、厳密な関節角度や筋長・力を示さない。","sourceIds":["ARM","MUSCLE"]});
// Phase 2B: new knee experiment and nine supplemental questions.
Object.assign(sources,{"JOINT":{"name":"OpenStax — Anatomy and Physiology 2e, 9.6 Anatomy of Selected Synovial Joints","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints","checkedAt":"2026-12-07（本文確認、教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"MOVEMENT":{"name":"OpenStax — Anatomy and Physiology 2e, 9.5 Types of Body Movements","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements","checkedAt":"2026-12-07（本文確認、教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"}});
sources.LEG.checkedAt="2026-12-07（11.6 本文確認、教材の専門査読待ち）";
labs.push({"id":"knee","name":"膝を動かすしくみ","goal":"M1","question":"膝を自分の力で伸ばすとき、主に働く太ももの前側の筋群は？","choices":["大腿四頭筋","ハムストリングス"],"answer":0,"states":["伸ばす方向","曲げる方向"],"explanation":"膝を伸ばす動きでは大腿四頭筋、曲げる動きではハムストリングスなどが主に働く。筋肉の張力は腱などを介して骨に伝わる。実際には負荷や姿勢に応じて他の筋肉も働き、両側の筋が同時に活動することもある。","assumptions":"太ももを固定し、膝を曲げ伸ばしする簡略モデル。膝の転がり・滑り・回旋、重力、負荷、個人差を省略。角度はモデル上の値であり、人体の実測や可動域の目安ではない。","sourceIds":["LEG","JOINT","MOVEMENT","MUSCLE"]});
questions.push(...[{"id":"Q-MOTION-L1-07","level":1,"objectiveId":"B2","type":"mc","stem":"ひざを まげると、どこが うごく？","answer":"ももの ほねと すねの ほねの つなぎめ","choices":["ももの ほねと すねの ほねの つなぎめ","あたまの ほね","はの つなぎめ"],"explanation":"膝関節で太ももとすねの骨の位置関係が変わる。","hint":"骨と骨のつなぎめに注目しよう。","organId":"bone-femur","sourceIds":["JOINT"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L1-08","level":1,"objectiveId":"M1","type":"mc","stem":"ひざを のばすとき、ももの どちらがわの きんにくが おもに はたらく？","answer":"まえがわ","choices":["まえがわ","うしろがわだけ","くび"],"explanation":"膝を伸ばすときは太ももの前側の大腿四頭筋が主に働く。","hint":"太ももの前と後ろを比べよう。","organId":"muscle-quadriceps","sourceIds":["LEG"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L1-09","level":1,"objectiveId":"M1","type":"mc","stem":"ひざを まげるとき、ももの うしろがわで はたらく きんにくは？","answer":"ハムストリングス","choices":["ハムストリングス","上腕三頭筋","頭蓋骨"],"explanation":"ハムストリングスは太ももの後ろ側にあり、膝を曲げる働きに関わる。","hint":"太ももの後ろ側の筋肉だよ。","organId":"muscle-quadriceps","sourceIds":["LEG"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L2-07","level":2,"objectiveId":"B2","type":"mc","stem":"膝を曲げるとき、骨と骨の間の角度はどうなる？","answer":"小さくなる","choices":["小さくなる","大きくなるだけ","必ず同じ"],"explanation":"膝の屈曲では大腿と下腿が近づき、骨と骨の間の角度が小さくなる。","hint":"伸ばした姿勢と曲げた姿勢を比べよう。","organId":"bone-femur","sourceIds":["MOVEMENT"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L2-08","level":2,"objectiveId":"M1","type":"mc","stem":"膝を曲げる働きを持つ太ももの後ろ側の筋群は？","answer":"ハムストリングス","choices":["ハムストリングス","大腿四頭筋","上腕二頭筋"],"explanation":"ハムストリングスは膝の屈曲に関わる筋群。","hint":"太ももの前側の筋群とは反対の働きをする。","organId":"muscle-quadriceps","sourceIds":["LEG"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L2-09","level":2,"objectiveId":"M2","type":"mc","stem":"膝のモデルから直接わかることは？","answer":"骨の角度の変化と主な筋肉の働き","choices":["骨の角度の変化と主な筋肉の働き","自分の正確な筋力","けがの有無"],"explanation":"模式モデルは動きの関係を学ぶもの。個人の体を測るものではない。","hint":"画面は学習用の模式モデル。","organId":"bone-femur","sourceIds":["JOINT","MOVEMENT"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L3-07","level":3,"objectiveId":"B2","type":"mc","stem":"膝関節の運動について正しい説明は？","answer":"曲げ伸ばしを主とし、屈曲時には回旋も可能","choices":["曲げ伸ばしを主とし、屈曲時には回旋も可能","完全な固定関節で動かない","球関節と同じように自由に全方向へ動く"],"explanation":"膝は主に屈伸を行い、屈曲位では一定の回旋も可能。","hint":"単純な蝶番ではなく、滑りや転がりなどもある。","organId":"bone-femur","sourceIds":["JOINT"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L3-08","level":3,"objectiveId":"M1","type":"mc","stem":"膝関節を自力で屈曲する場合に主に働く筋群は？","answer":"ハムストリングス","choices":["ハムストリングス","大腿四頭筋のみ","上腕三頭筋"],"explanation":"太ももの後ろ側のハムストリングスなどが膝屈曲に関わる。","hint":"太ももの前面と後面の筋群の役割を比較。","organId":"muscle-quadriceps","sourceIds":["LEG"],"contentVersion":1,"reviewStatus":"pending","course":"motion"},{"id":"Q-MOTION-L3-09","level":3,"objectiveId":"M2","type":"mc","stem":"同じ膝の角度なら筋肉の活動は必ず同じ？","answer":"負荷や動作などによって異なる","choices":["負荷や動作などによって異なる","必ず同じ","筋肉は一切働かない"],"explanation":"関節角度だけでは筋活動を決められない。負荷、姿勢、動作などに依存する。","hint":"静止角度は筋活動の測定値ではない。","organId":"muscle-quadriceps","sourceIds":["MUSCLE","JOINT"],"contentVersion":1,"reviewStatus":"pending","course":"motion"}]);
// Phase 2C: additive nervous-system content; previous IDs and routes preserved.
Object.assign(sources,{"NERVOUS":{"name":"OpenStax A&P 2e — 12.1 Basic Structure and Function of the Nervous System","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/12-1-basic-structure-and-function-of-the-nervous-system","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"REFLEX":{"name":"OpenStax A&P 2e — 14.3 Motor Responses","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/14-3-motor-responses","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"SYNAPSE":{"name":"OpenStax A&P 2e — 12.5 Communication Between Neurons","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/12-5-communication-between-neurons","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"}});
Object.assign(systems,{nerve:"神経"});
Object.assign(goals,{N1:"中枢と末梢",N2:"神経の情報伝達",N3:"随意運動と反射"});
organs.push(...[{"id":"nerve-brain","name":"脳","reading":"のう","system":"nerve","levels":["からだの いろいろな しごとを まとめる。","感覚の情報を受け取り、考えたり、記憶したり、体を動かしたりすることに関わる。","大脳・小脳・脳幹などの領域が協調して、感覚処理、運動、認知、生命維持の調節に関わる。"],"region":"頭蓋骨の内側","sourceIds":["NERVOUS"],"relatedIds":["nerve-spinal","nerve-peripheral","bone-skull"],"version":1,"reviewStatus":"pending"},{"id":"nerve-spinal","name":"脊髄","reading":"せきずい","system":"nerve","levels":["のうと からだを つなぐ だいじな みち。","脳と体の間で信号を伝え、一部の反射の回路をつくる。","脊柱管内にあり、上行路・下行路と局所回路が感覚・運動・反射に関わる。成人の脊髄は通常、腰の上部で終わり、その下には神経根が続く。"],"region":"背骨の内側","sourceIds":["NERVOUS","REFLEX"],"relatedIds":["nerve-brain","nerve-peripheral","bone-spine"],"version":1,"reviewStatus":"pending"},{"id":"nerve-peripheral","name":"末梢神経","reading":"まっしょうしんけい","system":"nerve","levels":["からだの あちこちに しらせを とどける。","脳・脊髄と体の各部をつなぎ、感覚や運動などの信号を伝える。","中枢神経系の外にある神経や神経節などからなる。神経には感覚線維や運動線維などが含まれる。"],"region":"全身","sourceIds":["NERVOUS"],"relatedIds":["nerve-spinal","nerve-neuron","nerve-receptor"],"version":1,"reviewStatus":"pending"},{"id":"nerve-neuron","name":"神経細胞","reading":"しんけいさいぼう","system":"nerve","levels":["しらせを うけとって つたえる さいぼう。","神経細胞は信号を受け取り、軸索などを通じて別の細胞に伝える。","代表的な神経細胞は細胞体・樹状突起・軸索を持つ。軸索の活動電位などで信号を伝える。形や髄鞘の有無は細胞によって異なる。"],"region":"脳・脊髄・末梢神経系","sourceIds":["NERVOUS"],"relatedIds":["nerve-synapse","nerve-peripheral","integrated-cell"],"version":1,"reviewStatus":"pending"},{"id":"nerve-synapse","name":"シナプス","reading":"しなぷす","system":"nerve","levels":["しらせを つぎの さいぼうへ つたえる ばしょ。","神経細胞から別の細胞に信号を伝える接続部。","化学シナプスでは神経伝達物質が放出され、受容体に作用する。電気シナプスもある。"],"region":"神経細胞の接続部など","sourceIds":["SYNAPSE"],"relatedIds":["nerve-neuron","nerve-peripheral"],"version":1,"reviewStatus":"pending"},{"id":"nerve-receptor","name":"感覚受容器","reading":"かんかくじゅようき","system":"nerve","levels":["さわったことなどを しらせる しくみ。","光や圧力、温度などの刺激を受け取り、神経系への信号につなげる。","刺激に応じた受容機構によって神経信号が生じる。皮膚には機械刺激や温度などに応答する多様な受容器がある。"],"region":"皮膚・感覚器など","sourceIds":["NERVOUS"],"relatedIds":["nerve-peripheral","nerve-brain","nerve-neuron"],"version":1,"reviewStatus":"pending"}]);
journeys.push({"id":"nerve","name":"神経信号の旅","icon":"信","subtitle":"触れた情報から、自分で腕を動かすまで","token":"nerve","nodes":[{"id":"touch","name":"刺激を受け取る","text":"手の皮膚の受容器が触れた刺激を受け取る。","organId":"nerve-receptor","levels":["ものに ふれたことを うけとる。","手の皮膚の受容器が触れた刺激を受け取る。","皮膚の機械受容器が刺激を神経信号に変換する。"]},{"id":"sensory","name":"感覚神経","text":"感覚神経を通じて、情報が脊髄へ向かう。","organId":"nerve-peripheral","levels":["しらせが のうへ むかう。","感覚神経を通じて、情報が脊髄へ向かう。","感覚ニューロンが末梢から脊髄へ情報を伝える。"]},{"id":"spine","name":"脊髄","text":"触れた情報が脊髄から脳へ伝わる経路を進む。","organId":"nerve-spinal","levels":["せきずいを とおって のうへ。","触れた情報が脊髄から脳へ伝わる経路を進む。","この例では脊髄の上行性経路などを介して感覚情報が脳へ伝達される。"]},{"id":"brain","name":"脳で判断","text":"触れたことを感じ、自分の意思で腕を動かすと決める。","organId":"nerve-brain","levels":["のうで かんがえて、うでを うごかすと きめる。","触れたことを感じ、自分の意思で腕を動かすと決める。","感覚処理と運動計画に複数の脳領域が関与し、運動指令が下行性経路へ伝わる。"]},{"id":"motor","name":"運動神経","text":"脳からの指令は脊髄を経由し、運動神経から筋肉に伝わる。","organId":"nerve-peripheral","levels":["うごけ、という しらせが きんにくへ。","脳からの指令は脊髄を経由し、運動神経から筋肉に伝わる。","下行性経路を経由した指令が脊髄運動ニューロンに伝わり、その軸索が骨格筋へ信号を送る。"]},{"id":"muscle","name":"筋肉が働く","text":"筋肉が収縮して骨を引き、腕が動く。","organId":"muscle-biceps","levels":["きんにくが はたらいて、うでが うごく。","筋肉が収縮して骨を引き、腕が動く。","神経筋接合部で信号が伝達され、骨格筋の収縮が関節運動を起こす。"]}],"cycle":false,"sourceIds":["NERVOUS","REFLEX","SYNAPSE"],"edges":[{"to":"sensory","kind":"nerve-signal","from":"touch"},{"to":"spine","kind":"nerve-signal","from":"sensory"},{"to":"brain","kind":"nerve-signal","from":"spine"},{"to":"motor","kind":"nerve-signal","from":"brain"},{"to":"muscle","kind":"nerve-signal","from":"motor"}],"version":1,"reviewStatus":"pending"});
labs.push({"id":"reflex","name":"反射のしくみ","goal":"N3","question":"熱いものから手を引っ込める脊髄反射では、最初の運動指令をつなぐ回路はどこ？","choices":["脊髄","考えて決める大脳の回路だけ"],"answer":0,"states":["考えて動かす例","引っ込め反射の例"],"explanation":"手に触れた情報を脳で処理して自分で腕を動かす場合と、熱いものから手を引く脊髄反射では経路が異なる。反射では感覚神経から脊髄の回路を経て運動神経に信号が伝わる。脳にも感覚情報が伝わるが、最初の反応を意識して決める必要はない。","assumptions":"代表的な随意運動と脊髄反射の定性的な比較。介在ニューロン・複数の筋・脳への並行経路は一部を簡略化。速度や反射の強さを計測しない。実際に熱いものに触れたり、反射を試したりしない。","sourceIds":["NERVOUS","REFLEX"]});
questions.push(...[{"id":"Q-NERVE-L1-01","level":1,"objectiveId":"N1","type":"mc","stem":"からだの しらせを まとめて かんがえる ところは？","answer":"脳","choices":["脳","胃","小腸"],"explanation":"脳は感覚や運動、考える働きに関わる。","hint":"からだの いろいろな しごとを まとめる。","organId":"nerve-brain","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L1-02","level":1,"objectiveId":"N1","type":"mc","stem":"せぼねの なかで のうと からだを つなぐのは？","answer":"脊髄","choices":["脊髄","大腿骨","食道"],"explanation":"脊髄は背骨の内側にある。","hint":"のうと からだを つなぐ だいじな みち。","organId":"nerve-spinal","sourceIds":["NERVOUS","REFLEX"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L1-03","level":1,"objectiveId":"N2","type":"mc","stem":"さわったことを うけとる しくみは？","answer":"感覚受容器","choices":["感覚受容器","赤血球","胆のう"],"explanation":"感覚受容器が刺激を受け取る。","hint":"さわったことなどを しらせる しくみ。","organId":"nerve-receptor","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L1-04","level":1,"objectiveId":"N2","type":"mc","stem":"しらせを うけとって つたえる さいぼうは？","answer":"神経細胞","choices":["神経細胞","赤血球だけ","歯"],"explanation":"神経細胞は情報の伝達に関わる。","hint":"しらせを うけとって つたえる さいぼう。","organId":"nerve-neuron","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L1-05","level":1,"objectiveId":"N2","type":"mc","stem":"しらせが きんにくに とどくと、なにが おこる？","answer":"きんにくが はたらく","choices":["きんにくが はたらく","骨が 消える","胃が 呼吸する"],"explanation":"筋肉は信号を受けて働く。","hint":"からだの あちこちに しらせを とどける。","organId":"nerve-peripheral","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L1-06","level":1,"objectiveId":"N3","type":"mc","stem":"あついものから てを ひく はんしゃは？","answer":"かんがえて きめる まえに おこることがある","choices":["かんがえて きめる まえに おこることがある","いつも かんがえてから","ちの いろが かわるだけ"],"explanation":"脊髄反射は意識的に決めなくても起こる。","hint":"のうと からだを つなぐ だいじな みち。","organId":"nerve-spinal","sourceIds":["NERVOUS","REFLEX"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L2-01","level":2,"objectiveId":"N1","type":"mc","stem":"中枢神経系を構成するのは？","answer":"脳と脊髄","choices":["脳と脊髄","肺と心臓","脳と胃"],"explanation":"脳と脊髄が中枢神経系を構成する。","hint":"感覚の情報を受け取り、考えたり、記憶したり、体を動かしたりすることに関わる。","organId":"nerve-brain","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L2-02","level":2,"objectiveId":"N2","type":"mc","stem":"手で触れた情報を中枢へ送るのは？","answer":"感覚神経","choices":["感覚神経","消化管","運動神経だけ"],"explanation":"感覚神経は刺激の情報を中枢へ伝える。","hint":"光や圧力、温度などの刺激を受け取り、神経系への信号につなげる。","organId":"nerve-receptor","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L2-03","level":2,"objectiveId":"N2","type":"mc","stem":"神経細胞から別の細胞に信号を渡す接続部は？","answer":"シナプス","choices":["シナプス","肺胞","柔毛"],"explanation":"シナプスは細胞間の信号伝達に関わる。","hint":"神経細胞から別の細胞に信号を伝える接続部。","organId":"nerve-synapse","sourceIds":["SYNAPSE"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L2-04","level":2,"objectiveId":"N2","type":"mc","stem":"運動神経の主な働きは？","answer":"筋肉などへ信号を伝える","choices":["筋肉などへ信号を伝える","酸素を血液に溶かす","食べ物を消化する"],"explanation":"運動神経は筋肉などに運動の指令を伝える。","hint":"脳・脊髄と体の各部をつなぎ、感覚や運動などの信号を伝える。","organId":"nerve-peripheral","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L2-05","level":2,"objectiveId":"N3","type":"order","stem":"熱いものから手を引く脊髄反射で、運動に先立つ代表的な経路は？","answer":["刺激","感覚神経","脊髄の回路","運動神経","筋肉"],"choices":["刺激","感覚神経","脊髄の回路","運動神経","筋肉"],"explanation":"感覚神経から脊髄内の回路を通り、運動神経から筋肉へ。","hint":"脳と体の間で信号を伝え、一部の反射の回路をつくる。","organId":"nerve-spinal","sourceIds":["NERVOUS","REFLEX"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L2-06","level":2,"objectiveId":"N3","type":"mc","stem":"脊髄反射が起きたとき、脳に感覚情報は伝わる？","answer":"伝わることがある","choices":["伝わることがある","絶対に伝わらない","必ず脳から先に運動指令が出る"],"explanation":"反射の局所回路と脳への感覚情報の経路は区別する。","hint":"感覚の情報を受け取り、考えたり、記憶したり、体を動かしたりすることに関わる。","organId":"nerve-brain","sourceIds":["NERVOUS","REFLEX"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L3-01","level":3,"objectiveId":"N1","type":"mc","stem":"末梢神経系の説明として適切なのは？","answer":"中枢の外にある神経や神経節など","choices":["中枢の外にある神経や神経節など","脳と脊髄そのものだけ","骨と筋肉だけ"],"explanation":"末梢神経系は中枢神経系の外の神経・神経節など。","hint":"中枢神経系の外にある神経や神経節などからなる。神経には感覚線維や運動線維などが含まれる。","organId":"nerve-peripheral","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L3-02","level":3,"objectiveId":"N2","type":"mc","stem":"代表的な神経細胞で信号を遠くへ伝える突起は？","answer":"軸索","choices":["軸索","小腸の柔毛","肺胞"],"explanation":"軸索は神経信号を他の細胞の近くへ伝える。","hint":"代表的な神経細胞は細胞体・樹状突起・軸索を持つ。軸索の活動電位などで信号を伝える。形や髄鞘の有無は細胞によって異なる。","organId":"nerve-neuron","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L3-03","level":3,"objectiveId":"N2","type":"mc","stem":"化学シナプスで情報を伝える主な物質は？","answer":"神経伝達物質","choices":["神経伝達物質","胆汁","ヘモグロビン"],"explanation":"化学シナプスでは神経伝達物質が受容体などに作用する。","hint":"化学シナプスでは神経伝達物質が放出され、受容体に作用する。電気シナプスもある。","organId":"nerve-synapse","sourceIds":["SYNAPSE"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L3-04","level":3,"objectiveId":"N2","type":"mc","stem":"すべての神経細胞は同じ形で髄鞘を持つ？","answer":"いいえ。形や髄鞘の有無は異なる","choices":["いいえ。形や髄鞘の有無は異なる","はい。すべて同じ形","はい。すべて赤血球と同じ形"],"explanation":"神経細胞の形や髄鞘の有無には多様性がある。","hint":"代表的な神経細胞は細胞体・樹状突起・軸索を持つ。軸索の活動電位などで信号を伝える。形や髄鞘の有無は細胞によって異なる。","organId":"nerve-neuron","sourceIds":["NERVOUS"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L3-05","level":3,"objectiveId":"N3","type":"mc","stem":"手を引く脊髄反射の回路に関して適切な説明は？","answer":"脊髄内の介在ニューロンなどを介して運動ニューロンに伝わる","choices":["脊髄内の介在ニューロンなどを介して運動ニューロンに伝わる","感覚神経から筋肉へ直接つながるだけ","必ず意識的判断を待つ"],"explanation":"引っ込め反射には脊髄の介在ニューロンなどが関わる。","hint":"脊柱管内にあり、上行路・下行路と局所回路が感覚・運動・反射に関わる。成人の脊髄は通常、腰の上部で終わり、その下には神経根が続く。","organId":"nerve-spinal","sourceIds":["NERVOUS","REFLEX"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"},{"id":"Q-NERVE-L3-06","level":3,"objectiveId":"N3","type":"mc","stem":"この反射モデルから直接わかることは？","answer":"代表的な信号経路の関係","choices":["代表的な信号経路の関係","個人の反射時間の実測値","神経の病気の有無"],"explanation":"学習用の定性的モデルは実際の反射速度や健康状態を判定しない。","hint":"脊柱管内にあり、上行路・下行路と局所回路が感覚・運動・反射に関わる。成人の脊髄は通常、腰の上部で終わり、その下には神経根が続く。","organId":"nerve-spinal","sourceIds":["NERVOUS","REFLEX"],"contentVersion":1,"reviewStatus":"pending","course":"nerve"}]);

// Phase 2D: immune-system learning, not a clinical simulation.
Object.assign(sources,{"INNATE":{"name":"OpenStax A&P 2e — 21.2 Barrier Defenses and the Innate Immune Response","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/21-2-barrier-defenses-and-the-innate-immune-response","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"IMMUNE_T":{"name":"OpenStax A&P 2e — 21.3 The Adaptive Immune Response: T lymphocytes and Their Functional Types","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/21-3-the-adaptive-immune-response-t-lymphocytes-and-their-functional-types","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"IMMUNE_B":{"name":"OpenStax A&P 2e — 21.4 The Adaptive Immune Response: B-lymphocytes and Antibodies","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/21-4-the-adaptive-immune-response-b-lymphocytes-and-antibodies","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"}});
Object.assign(systems,{immune:"免疫"});
Object.assign(goals,{IMM1:"自然免疫",IMM2:"免疫細胞の連携",IMM3:"抗体と免疫記憶"});
organs.push(...[{"id":"immune-macrophage","name":"マクロファージ","reading":"まくろふぁーじ","system":"immune","levels":["からだに はいった ばいきんなどを とりこむ。","組織で異物や死んだ細胞などを取り込み、分解する。免疫の仲間にも情報を伝える。","自然免疫の貪食細胞。病原体などの取り込み・分解、サイトカイン分泌、抗原提示にも関わる。"],"region":"組織など","sourceIds":["INNATE"],"relatedIds":["immune-neutrophil","immune-dendritic"],"version":1,"reviewStatus":"pending"},{"id":"immune-neutrophil","name":"好中球","reading":"こうちゅうきゅう","system":"immune","levels":["ばいきんなどが はいった ところに あつまる。","血液から感染部位に集まり、細菌などを取り込んで処理する白血球。","自然免疫の顆粒球。感染部位への遊走、貪食などを行う。分葉核を持つことが多い。"],"region":"血液・感染した組織","sourceIds":["INNATE"],"relatedIds":["immune-macrophage","circ-plasma"],"version":1,"reviewStatus":"pending"},{"id":"immune-dendritic","name":"樹状細胞","reading":"じゅじょうさいぼう","system":"immune","levels":["みつけた ものの しるしを なかまに つたえる。","異物に由来する抗原の情報をT細胞へ提示し、獲得免疫の開始に関わる。","代表的な抗原提示細胞。組織からリンパ節などへ移動し、抗原由来ペプチドをMHC分子で提示し、適切な共刺激とともにT細胞の活性化を助ける。"],"region":"組織・リンパ節など","sourceIds":["IMMUNE_T"],"relatedIds":["immune-helper-t","immune-macrophage"],"version":1,"reviewStatus":"pending"},{"id":"immune-helper-t","name":"ヘルパーT細胞","reading":"へるぱーてぃーさいぼう","system":"immune","levels":["なかまの はたらきを たすける。","ほかの免疫細胞の働きを調節するT細胞の一種。B細胞が抗体をつくる細胞に変化するのを助ける場合がある。","CD4陽性T細胞の一群。抗原提示と共刺激などによって活性化し、サイトカインや細胞間接触でB細胞や他の免疫細胞を調節する。感染細胞を直接排除する細胞傷害性T細胞とは役割が異なる。"],"region":"リンパ節・組織など","sourceIds":["IMMUNE_T"],"relatedIds":["immune-dendritic","immune-plasma"],"version":1,"reviewStatus":"pending"},{"id":"immune-plasma","name":"形質細胞（B細胞由来）","reading":"けいしつさいぼう（びーさいぼうゆらい）","system":"immune","levels":["からだを まもる こうたいを つくる。","活性化したB細胞の一部が形質細胞になって抗体を分泌する。別の一部は記憶B細胞になる。","活性化したB細胞が分化し、特定の抗原に結合する抗体を大量に分泌する。記憶B細胞は同じ抗原への再応答を助ける。すべてのB細胞が形質細胞になるわけではない。"],"region":"リンパ組織・骨髄など","sourceIds":["IMMUNE_B"],"relatedIds":["immune-antibody","immune-helper-t"],"version":1,"reviewStatus":"pending"},{"id":"immune-antibody","name":"抗体","reading":"こうたい","system":"immune","levels":["きまった しるしに くっつく たんぱくしつ。","特定の抗原に結合するタンパク質。病原体の働きを妨げたり、ほかの免疫反応を助けたりする。","免疫グロブリン。代表的なY字形の抗体では二つの腕の先端が抗原結合部位で、Fc領域は他の免疫成分との相互作用に関わる。抗体だけですべての病原体を排除できるわけではない。"],"region":"血液・組織液・分泌液など","sourceIds":["IMMUNE_B"],"relatedIds":["immune-plasma","immune-macrophage"],"version":1,"reviewStatus":"pending"}]);
journeys.push({"id":"immune","name":"免疫防衛ミッション","icon":"守","subtitle":"免疫細胞の連携を調べよう","token":"immune","nodes":[{"id":"engulf","name":"異物を取り込む","organId":"immune-macrophage","levels":["ばいきんなどを とりこむ なかまが いる。","皮膚などの防御をすり抜けた細菌に対し、マクロファージなどが働く。","組織のマクロファージなどが病原体を認識し、貪食や炎症シグナルの放出を行う。"],"text":"皮膚などの防御をすり抜けた細菌に対し、マクロファージなどが働く。","checkpoint":{"prompt":"組織にいて、異物や死んだ細胞を取り込む代表的な細胞は？","choices":["immune-macrophage","immune-helper-t","immune-plasma"],"answer":"immune-macrophage"}},{"id":"recruit","name":"感染部位に集まる","organId":"immune-neutrophil","levels":["なかまが ばいきんなどの いる ところへ あつまる。","好中球などが感染部位へ集まる。マクロファージなどの働きと並行して進む。","炎症シグナルなどに応じて好中球が血管から組織へ移動し、貪食などを行う。"],"text":"好中球などが感染部位へ集まる。マクロファージなどの働きと並行して進む。","checkpoint":{"prompt":"血液から感染部位へ集まる代表的な貪食細胞は？","choices":["immune-neutrophil","immune-dendritic","immune-antibody"],"answer":"immune-neutrophil"}},{"id":"present","name":"抗原の情報を伝える","organId":"immune-dendritic","levels":["みつけた しるしを なかまに つたえる。","樹状細胞などが抗原の情報をT細胞へ伝える。","樹状細胞による抗原提示と共刺激が抗原特異的なT細胞の活性化に関わる。"],"text":"樹状細胞などが抗原の情報をT細胞へ伝える。","checkpoint":{"prompt":"抗原を提示してT細胞の活性化を助ける代表的な細胞は？","choices":["immune-dendritic","immune-plasma","immune-antibody"],"answer":"immune-dendritic"}},{"id":"coordinate","name":"仲間の働きを助ける","organId":"immune-helper-t","levels":["なかまが はたらくのを たすける。","ヘルパーT細胞などがB細胞の活性化を助ける場合がある。","この例はタンパク質抗原に対するT細胞依存性の抗体応答。B細胞自身の抗原認識とT細胞の助けなどが必要になる。"],"text":"ヘルパーT細胞などがB細胞の活性化を助ける場合がある。","checkpoint":{"prompt":"B細胞の活性化を助けるT細胞の一種は？","choices":["immune-helper-t","immune-neutrophil","immune-antibody"],"answer":"immune-helper-t"}},{"id":"secrete","name":"抗体を分泌する","organId":"immune-plasma","levels":["こうたいを つくって だす。","活性化したB細胞の一部が形質細胞となり抗体を分泌する。記憶B細胞も生じる。","B細胞の増殖・分化により、抗体分泌形質細胞や記憶B細胞が生じる。"],"text":"活性化したB細胞の一部が形質細胞となり抗体を分泌する。記憶B細胞も生じる。","checkpoint":{"prompt":"抗体を分泌するB細胞由来の細胞は？","choices":["immune-plasma","immune-macrophage","immune-dendritic"],"answer":"immune-plasma"}},{"id":"bind","name":"特定の抗原に結合する","organId":"immune-antibody","levels":["こうたいは あう しるしに くっつく。","抗体は特定の抗原に結合して、病原体の働きを妨げたり、排除を助けたりする。記憶細胞などは次の応答にも関わる。","抗体の抗原結合部位が対応する抗原に結合する。中和や他の免疫成分による排除を助ける。記憶細胞による再応答は状況によって異なる。"],"text":"抗体は特定の抗原に結合して、病原体の働きを妨げたり、排除を助けたりする。記憶細胞などは次の応答にも関わる。","checkpoint":{"prompt":"特定の抗原に結合するタンパク質は？","choices":["immune-antibody","immune-neutrophil","immune-helper-t"],"answer":"immune-antibody"}}],"cycle":false,"sourceIds":["INNATE","IMMUNE_T","IMMUNE_B"],"edges":[{"to":"recruit","kind":"learning-order","from":"engulf"},{"to":"present","kind":"learning-order","from":"recruit"},{"to":"coordinate","kind":"learning-order","from":"present"},{"to":"secrete","kind":"learning-order","from":"coordinate"},{"to":"bind","kind":"learning-order","from":"secrete"}],"version":1,"reviewStatus":"pending"});
labs.push({"id":"immunity","name":"抗体と抗原の組み合わせ","goal":"IMM3","question":"同じ抗原Aに結合できる抗体は、別の形の抗原Bにも必ず結合できる？","choices":["必ず結合する","必ずしも結合しない"],"answer":1,"states":["抗原A（対応する例）","抗原B（対応しない例）"],"explanation":"抗体の腕の先端は対応する抗原の一部に結合する。この模型ではAと結合し、Bとは結合しない。実際には交差反応などもあり、単純な形だけで結合を判定できない。記憶B細胞などが同じ抗原への次の応答を助ける。","assumptions":"形の対応だけを示す定性的な学習モデル。実際の分子構造・結合強度・免疫力・感染リスクを示さない。抗原A/Bは架空の例。","sourceIds":["IMMUNE_B"]});
questions.push(...[{"id":"Q-IMMUNE-L1-01","level":1,"objectiveId":"IMM1","type":"mc","stem":"ばいきんなどを とりこむ はたらきを するのは？","answer":"マクロファージ","choices":["マクロファージ","胃","赤血球"],"explanation":"マクロファージは異物を取り込む。","hint":"からだに はいった ばいきんなどを とりこむ。","organId":"immune-macrophage","sourceIds":["INNATE"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L1-02","level":1,"objectiveId":"IMM1","type":"mc","stem":"かんせんした ところに あつまる はっけっきゅうの 一しゅは？","answer":"好中球","choices":["好中球","赤血球","心臓"],"explanation":"好中球は感染部位に集まり、細菌などを処理する。","hint":"ばいきんなどが はいった ところに あつまる。","organId":"immune-neutrophil","sourceIds":["INNATE"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L1-03","level":1,"objectiveId":"IMM2","type":"mc","stem":"Tさいぼうに しるしを つたえる なかまは？","answer":"樹状細胞","choices":["樹状細胞","赤血球","肺胞"],"explanation":"樹状細胞は抗原の情報をT細胞に伝える。","hint":"みつけた ものの しるしを なかまに つたえる。","organId":"immune-dendritic","sourceIds":["IMMUNE_T"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L1-04","level":1,"objectiveId":"IMM2","type":"mc","stem":"Bさいぼうなどの はたらきを たすける なかまは？","answer":"ヘルパーT細胞","choices":["ヘルパーT細胞","食道","赤血球"],"explanation":"ヘルパーT細胞は他の免疫細胞の働きを助ける。","hint":"なかまの はたらきを たすける。","organId":"immune-helper-t","sourceIds":["IMMUNE_T"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L1-05","level":1,"objectiveId":"IMM3","type":"mc","stem":"こうたいを たくさん つくって だすのは？","answer":"形質細胞","choices":["形質細胞","骨","心臓"],"explanation":"形質細胞は活性化したB細胞から生じ、抗体を分泌する。","hint":"からだを まもる こうたいを つくる。","organId":"immune-plasma","sourceIds":["IMMUNE_B"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L1-06","level":1,"objectiveId":"IMM3","type":"mc","stem":"こうたいは どんな しるしに くっつく？","answer":"あう しるし","choices":["あう しるし","すべての しるし","しるしには くっつかない"],"explanation":"抗体は対応する抗原に結合する。","hint":"きまった しるしに くっつく たんぱくしつ。","organId":"immune-antibody","sourceIds":["IMMUNE_B"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L2-01","level":2,"objectiveId":"IMM1","type":"mc","stem":"自然免疫で貪食を行う細胞の例は？","answer":"マクロファージと好中球","choices":["マクロファージと好中球","赤血球と神経細胞","心筋細胞と骨細胞"],"explanation":"マクロファージと好中球は自然免疫の貪食細胞。","hint":"組織で異物や死んだ細胞などを取り込み、分解する。免疫の仲間にも情報を伝える。","organId":"immune-macrophage","sourceIds":["INNATE"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L2-02","level":2,"objectiveId":"IMM1","type":"mc","stem":"自然免疫と獲得免疫の関係は？","answer":"互いに連携する","choices":["互いに連携する","必ず完全に別々に働く","どちらも抗体だけで働く"],"explanation":"自然免疫と獲得免疫は連携し、働く時期も重なる。","hint":"血液から感染部位に集まり、細菌などを取り込んで処理する白血球。","organId":"immune-neutrophil","sourceIds":["INNATE"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L2-03","level":2,"objectiveId":"IMM2","type":"mc","stem":"樹状細胞の代表的な働きは？","answer":"抗原の情報をT細胞に提示する","choices":["抗原の情報をT細胞に提示する","酸素を運ぶ","胆汁をつくる"],"explanation":"樹状細胞は抗原提示に関わる。","hint":"異物に由来する抗原の情報をT細胞へ提示し、獲得免疫の開始に関わる。","organId":"immune-dendritic","sourceIds":["IMMUNE_T"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L2-04","level":2,"objectiveId":"IMM2","type":"mc","stem":"ヘルパーT細胞の働きの例は？","answer":"B細胞の活性化を助ける","choices":["B細胞の活性化を助ける","赤血球を酸素で満たす","抗体そのものになる"],"explanation":"ヘルパーT細胞はB細胞などの働きを調節する。","hint":"ほかの免疫細胞の働きを調節するT細胞の一種。B細胞が抗体をつくる細胞に変化するのを助ける場合がある。","organId":"immune-helper-t","sourceIds":["IMMUNE_T"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L2-05","level":2,"objectiveId":"IMM3","type":"mc","stem":"抗体を分泌する形質細胞は何に由来する？","answer":"B細胞","choices":["B細胞","赤血球","筋細胞"],"explanation":"活性化したB細胞の一部は形質細胞になる。","hint":"活性化したB細胞の一部が形質細胞になって抗体を分泌する。別の一部は記憶B細胞になる。","organId":"immune-plasma","sourceIds":["IMMUNE_B"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L2-06","level":2,"objectiveId":"IMM3","type":"mc","stem":"免疫記憶に関わるのは？","answer":"記憶B細胞など","choices":["記憶B細胞など","抗体の形だけ","赤血球だけ"],"explanation":"記憶B細胞や記憶T細胞などが再応答に関わる。","hint":"活性化したB細胞の一部が形質細胞になって抗体を分泌する。別の一部は記憶B細胞になる。","organId":"immune-plasma","sourceIds":["IMMUNE_B"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L3-01","level":3,"objectiveId":"IMM1","type":"mc","stem":"好中球の代表的な働きは？","answer":"感染部位への遊走と貪食","choices":["感染部位への遊走と貪食","抗体の大量分泌","神経伝達物質だけの分泌"],"explanation":"好中球は感染部位に移動し、細菌などを貪食する。","hint":"自然免疫の顆粒球。感染部位への遊走、貪食などを行う。分葉核を持つことが多い。","organId":"immune-neutrophil","sourceIds":["INNATE"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L3-02","level":3,"objectiveId":"IMM1","type":"mc","stem":"マクロファージは貪食以外に何に関わる？","answer":"炎症シグナルや抗原提示","choices":["炎症シグナルや抗原提示","肺の換気そのもの","赤血球の酸素結合"],"explanation":"マクロファージには貪食に加え情報伝達などの働きがある。","hint":"自然免疫の貪食細胞。病原体などの取り込み・分解、サイトカイン分泌、抗原提示にも関わる。","organId":"immune-macrophage","sourceIds":["INNATE"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L3-03","level":3,"objectiveId":"IMM2","type":"mc","stem":"樹状細胞がT細胞の活性化を助ける代表的な仕組みは？","answer":"抗原提示と共刺激","choices":["抗原提示と共刺激","抗体の分泌だけ","血液の凝固だけ"],"explanation":"抗原提示と適切な共刺激などによってT細胞の活性化が助けられる。","hint":"代表的な抗原提示細胞。組織からリンパ節などへ移動し、抗原由来ペプチドをMHC分子で提示し、適切な共刺激とともにT細胞の活性化を助ける。","organId":"immune-dendritic","sourceIds":["IMMUNE_T"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L3-04","level":3,"objectiveId":"IMM2","type":"mc","stem":"ヘルパーT細胞と細胞傷害性T細胞は？","answer":"主な役割が異なる","choices":["主な役割が異なる","すべて同じ役割","どちらも抗体そのもの"],"explanation":"ヘルパーT細胞は免疫応答の調節、細胞傷害性T細胞は感染細胞などの排除に関わる。","hint":"CD4陽性T細胞の一群。抗原提示と共刺激などによって活性化し、サイトカインや細胞間接触でB細胞や他の免疫細胞を調節する。感染細胞を直接排除する細胞傷害性T細胞とは役割が異なる。","organId":"immune-helper-t","sourceIds":["IMMUNE_T"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L3-05","level":3,"objectiveId":"IMM3","type":"mc","stem":"Y字形の代表的な抗体の抗原結合部位は？","answer":"二つの腕の先端","choices":["二つの腕の先端","柄の先端だけ","細胞核の中"],"explanation":"抗原結合部位は腕の先端にある。","hint":"免疫グロブリン。代表的なY字形の抗体では二つの腕の先端が抗原結合部位で、Fc領域は他の免疫成分との相互作用に関わる。抗体だけですべての病原体を排除できるわけではない。","organId":"immune-antibody","sourceIds":["IMMUNE_B"],"contentVersion":1,"reviewStatus":"pending","course":"immune"},{"id":"Q-IMMUNE-L3-06","level":3,"objectiveId":"IMM3","type":"mc","stem":"この抗体模型から分かるのは？","answer":"特異的な結合の考え方","choices":["特異的な結合の考え方","個人の免疫力の数値","感染するかどうか"],"explanation":"定性的な模型から個人の感染リスクや免疫力は判定できない。","hint":"免疫グロブリン。代表的なY字形の抗体では二つの腕の先端が抗原結合部位で、Fc領域は他の免疫成分との相互作用に関わる。抗体だけですべての病原体を排除できるわけではない。","organId":"immune-antibody","sourceIds":["IMMUNE_B"],"contentVersion":1,"reviewStatus":"pending","course":"immune"}]);

// Phase 2E: sensory organs and qualitative exercise comparison.
Object.assign(sources,{"SENSE":{"name":"OpenStax A&P 2e — 14.1 Sensory Perception","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/14-1-sensory-perception","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"EXFLOW":{"name":"OpenStax A&P 2e — 20.4 Homeostatic Regulation of the Vascular System","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/20-4-homeostatic-regulation-of-the-vascular-system","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"EXHEART":{"name":"OpenStax A&P 2e — 19.4 Cardiac Physiology","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/19-4-cardiac-physiology","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"EXVENT":{"name":"OpenStax A&P 2e — 22.6 Modifications in Respiratory Functions","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/22-6-modifications-in-respiratory-functions","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"}});
Object.assign(systems,{sense:"感覚器"});
Object.assign(goals,{SEN1:"光・音・におい",SEN2:"味と皮膚感覚",EX1:"運動と器官の連携"});
organs.push(...[{"id":"sense-eye","name":"目（視覚）","reading":"め（しかく）","region":"眼球・網膜","system":"sense","levels":["ひかりを うけとって、ものを みる てがかりにする。","角膜と水晶体で光を曲げ、網膜の視細胞で受け取った情報が視神経を経て脳に伝わる。","網膜の桿体・錐体が光を受け、神経回路を経て視神経に信号が送られる。視覚は脳での情報処理も必要。"],"sourceIds":["SENSE"],"relatedIds":["nerve-brain","nerve-neuron"],"version":1,"reviewStatus":"pending"},{"id":"sense-ear","name":"耳（聴覚・平衡感覚）","reading":"みみ（ちょうかく・へいこうかんかく）","region":"外耳・中耳・内耳","system":"sense","levels":["おとを きく。からだの かたむきなども しらせる。","音で鼓膜が振動し、耳小骨を経て内耳の蝸牛へ伝わる。内耳は体の動きや傾きの感覚にも関わる。","蝸牛の有毛細胞が振動を神経信号に変える。前庭と半規管は頭の直線加速度・回転などの検出に関わる。"],"sourceIds":["SENSE"],"relatedIds":["nerve-brain","nerve-peripheral"],"version":1,"reviewStatus":"pending"},{"id":"sense-smell","name":"嗅覚（におい）","reading":"きゅうかく（におい）","region":"鼻腔上部の嗅上皮","system":"sense","levels":["においの もとを はなの おくで うけとる。","鼻腔上部の嗅上皮がにおい物質を受け取り、情報が脳に伝わる。","揮発性の物質が粘液に溶け、嗅覚受容体を刺激する。嗅神経の信号は嗅球などを経て処理される。"],"sourceIds":["SENSE"],"relatedIds":["resp-nose","nerve-brain"],"version":1,"reviewStatus":"pending"},{"id":"sense-taste","name":"味覚（味蕾）","reading":"みかく（みらい）","region":"舌などの味蕾","system":"sense","levels":["たべものの あじを うけとる しくみ。","味蕾の細胞が味のもととなる物質を受け取る。甘味・塩味・酸味・苦味・うま味が代表的な基本味。","味覚受容細胞が溶けた物質に反応し、神経に情報を伝える。味の感じ方には嗅覚なども関わり、舌を味ごとの固定領域に分けられない。"],"sourceIds":["SENSE"],"relatedIds":["digest-mouth","sense-smell","nerve-brain"],"version":1,"reviewStatus":"pending"},{"id":"sense-touch","name":"皮膚感覚","reading":"ひふかんかく","region":"皮膚など","system":"sense","levels":["さわったことや、あつさ・つめたさなどを しらせる。","皮膚の感覚受容器や神経終末が圧力・振動・温度・痛みなどの情報を受け取る。","皮膚には機械刺激・温度・組織損傷の危険などに応答する複数の受容器や神経終末がある。触覚以外の体性感覚は筋・関節などにも分布する。"],"sourceIds":["SENSE"],"relatedIds":["nerve-receptor","nerve-peripheral"],"version":1,"reviewStatus":"pending"}]);
labs.push({"id":"exercise","name":"運動すると体はどう変わる？","goal":"EX1","question":"安静時と比べ、一般的な持続運動中には筋肉への酸素の供給や換気はどうなる？","choices":["増える方向に調節される","必ず減る"],"answer":0,"states":["安静時","持続運動中"],"explanation":"筋肉の活動が増えると酸素やエネルギー源の需要が増え、二酸化炭素の産生も増える。心臓は血液を送り、肺は換気とガス交換を担う。神経などによる調節も働く。安静時にもこれらの働きは続いている。","assumptions":"健康な人の一般的な持続運動の傾向を表す定性的な比較。強度、年齢、個人差、運動種別で変化する。数値・個人の運動能力・心拍・健康状態を予測しない。実際に運動する必要はない。","sourceIds":["EXFLOW","EXHEART","EXVENT"]});
questions.push(...[{"id":"Q-SENSE-L1-01","level":1,"objectiveId":"SEN1","type":"mc","stem":"ひかりを うけとる 目の おくの しくみは？","answer":"網膜","choices":["網膜","耳小骨","味蕾"],"explanation":"目の奥の網膜で光の情報を受け取る。","hint":"ひかりを うけとって、ものを みる てがかりにする。","organId":"sense-eye","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L1-02","level":1,"objectiveId":"SEN1","type":"mc","stem":"おとを きく とき、ふるえる まくは？","answer":"鼓膜","choices":["鼓膜","横隔膜","網膜"],"explanation":"音で鼓膜が振動する。","hint":"おとを きく。からだの かたむきなども しらせる。","organId":"sense-ear","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L1-03","level":1,"objectiveId":"SEN1","type":"mc","stem":"においの てがかりを うけとるのは？","answer":"鼻の奥","choices":["鼻の奥","胃の中","骨の中"],"explanation":"鼻の奥の嗅上皮がにおい物質を受け取る。","hint":"においの もとを はなの おくで うけとる。","organId":"sense-smell","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L1-04","level":1,"objectiveId":"SEN2","type":"mc","stem":"あじを うけとる しくみは？","answer":"味蕾","choices":["味蕾","肺胞","赤血球"],"explanation":"味蕾の細胞が味の情報を受け取る。","hint":"たべものの あじを うけとる しくみ。","organId":"sense-taste","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L1-05","level":1,"objectiveId":"SEN2","type":"mc","stem":"さわったことを しらせるのは？","answer":"皮膚の感覚のしくみ","choices":["皮膚の感覚のしくみ","胃液","胆汁"],"explanation":"皮膚には刺激を受け取るしくみがある。","hint":"さわったことや、あつさ・つめたさなどを しらせる。","organId":"sense-touch","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L1-06","level":1,"objectiveId":"EX1","type":"mc","stem":"うんどうすると、よく はたらく きんにくに さんそを とどけるのは？","answer":"血液","choices":["血液","食道","胆のう"],"explanation":"血液が酸素を運び、筋肉の活動を支える。","hint":"筋肉の活動が増えると酸素やエネルギー源の需要が増え、二酸化炭素の産生も増える。心臓は血液を送り、肺は換気とガス交換を担う。神経などによる調節も働く。安静時にもこれらの働きは続いている。","organId":"integrated-systems","sourceIds":["EXFLOW","EXHEART","EXVENT"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L2-01","level":2,"objectiveId":"SEN1","type":"mc","stem":"光の情報が脳へ伝わる経路は？","answer":"網膜から視神経","choices":["網膜から視神経","鼓膜から食道","味蕾から気管"],"explanation":"網膜で受け取った光の情報は視神経を通じて脳へ伝わる。","hint":"角膜と水晶体で光を曲げ、網膜の視細胞で受け取った情報が視神経を経て脳に伝わる。","organId":"sense-eye","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L2-02","level":2,"objectiveId":"SEN1","type":"mc","stem":"音の振動を受けて神経信号に変える内耳の構造は？","answer":"蝸牛の有毛細胞","choices":["蝸牛の有毛細胞","肋骨","腎臓"],"explanation":"蝸牛の有毛細胞は振動を信号へ変換する。","hint":"音で鼓膜が振動し、耳小骨を経て内耳の蝸牛へ伝わる。内耳は体の動きや傾きの感覚にも関わる。","organId":"sense-ear","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L2-03","level":2,"objectiveId":"SEN1","type":"mc","stem":"嗅覚が受け取る主な刺激は？","answer":"におい物質","choices":["におい物質","光だけ","血圧だけ"],"explanation":"嗅覚受容体はにおい物質に応答する。","hint":"鼻腔上部の嗅上皮がにおい物質を受け取り、情報が脳に伝わる。","organId":"sense-smell","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L2-04","level":2,"objectiveId":"SEN2","type":"mc","stem":"味の感じ方には何が関わる？","answer":"味覚と嗅覚など","choices":["味覚と嗅覚など","舌の先だけ","骨の長さだけ"],"explanation":"味覚だけでなく嗅覚なども食べ物の風味に関わる。","hint":"味蕾の細胞が味のもととなる物質を受け取る。甘味・塩味・酸味・苦味・うま味が代表的な基本味。","organId":"sense-taste","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L2-05","level":2,"objectiveId":"SEN2","type":"mc","stem":"皮膚の感覚受容器が受け取る情報は？","answer":"圧力・温度など","choices":["圧力・温度など","光だけ","味だけ"],"explanation":"皮膚にはさまざまな刺激に応答するしくみがある。","hint":"皮膚の感覚受容器や神経終末が圧力・振動・温度・痛みなどの情報を受け取る。","organId":"sense-touch","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L2-06","level":2,"objectiveId":"EX1","type":"mc","stem":"持続運動中に一般的に起こる変化は？","answer":"換気と活動筋への血流が増える","choices":["換気と活動筋への血流が増える","心臓が止まる","肺の働きがなくなる"],"explanation":"活動筋の需要に合わせて呼吸と循環が調節される。","hint":"筋肉の活動が増えると酸素やエネルギー源の需要が増え、二酸化炭素の産生も増える。心臓は血液を送り、肺は換気とガス交換を担う。神経などによる調節も働く。安静時にもこれらの働きは続いている。","organId":"integrated-systems","sourceIds":["EXFLOW","EXHEART","EXVENT"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L3-01","level":3,"objectiveId":"SEN1","type":"mc","stem":"光の受容に関わる網膜の細胞は？","answer":"桿体と錐体","choices":["桿体と錐体","赤血球と血小板","好中球と形質細胞"],"explanation":"桿体・錐体が光の受容に関わる。","hint":"網膜の桿体・錐体が光を受け、神経回路を経て視神経に信号が送られる。視覚は脳での情報処理も必要。","organId":"sense-eye","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L3-02","level":3,"objectiveId":"SEN1","type":"mc","stem":"頭の回転の検出に関わる内耳の構造は？","answer":"半規管","choices":["半規管","鼓膜だけ","視神経"],"explanation":"半規管は回転による加速度を検出する。","hint":"蝸牛の有毛細胞が振動を神経信号に変える。前庭と半規管は頭の直線加速度・回転などの検出に関わる。","organId":"sense-ear","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L3-03","level":3,"objectiveId":"SEN1","type":"mc","stem":"嗅覚の受容で重要なのは？","answer":"におい物質と受容体の相互作用","choices":["におい物質と受容体の相互作用","光の反射だけ","赤血球の凝集"],"explanation":"嗅覚受容体に物質が作用して信号が生じる。","hint":"揮発性の物質が粘液に溶け、嗅覚受容体を刺激する。嗅神経の信号は嗅球などを経て処理される。","organId":"sense-smell","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L3-04","level":3,"objectiveId":"SEN2","type":"mc","stem":"舌の味覚の説明として適切なのは？","answer":"味ごとの固定地図は不正確","choices":["味ごとの固定地図は不正確","甘味は舌先でしか感じない","苦味は舌の奥だけで感じる"],"explanation":"味覚は単純な舌の固定地図で説明できない。","hint":"味覚受容細胞が溶けた物質に反応し、神経に情報を伝える。味の感じ方には嗅覚なども関わり、舌を味ごとの固定領域に分けられない。","organId":"sense-taste","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L3-05","level":3,"objectiveId":"SEN2","type":"mc","stem":"体性感覚の受容器はどこにある？","answer":"皮膚以外に筋や関節にもある","choices":["皮膚以外に筋や関節にもある","網膜だけ","味蕾だけ"],"explanation":"体性感覚は皮膚に限らず筋や関節などにも分布する。","hint":"皮膚には機械刺激・温度・組織損傷の危険などに応答する複数の受容器や神経終末がある。触覚以外の体性感覚は筋・関節などにも分布する。","organId":"sense-touch","sourceIds":["SENSE"],"contentVersion":1,"reviewStatus":"pending","course":"sense"},{"id":"Q-SENSE-L3-06","level":3,"objectiveId":"EX1","type":"mc","stem":"運動時に呼吸と循環が調節されるしくみは？","answer":"神経などの調節と組織の需要","choices":["神経などの調節と組織の需要","血液の色だけ","筋肉の長さだけ"],"explanation":"神経性調節や組織の需要などが呼吸・循環の変化に関わる。","hint":"筋肉の活動が増えると酸素やエネルギー源の需要が増え、二酸化炭素の産生も増える。心臓は血液を送り、肺は換気とガス交換を担う。神経などによる調節も働く。安静時にもこれらの働きは続いている。","organId":"integrated-systems","sourceIds":["EXFLOW","EXHEART","EXVENT"],"contentVersion":1,"reviewStatus":"pending","course":"sense"}]);
// Phase 2F
Object.assign(sources,{"ENDO":{"name":"OpenStax A&P 2e — 17.1 An Overview of the Endocrine System","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/17-1-an-overview-of-the-endocrine-system","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"HORM":{"name":"OpenStax A&P 2e — 17.2 Hormones","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/17-2-hormones","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"GLUC":{"name":"OpenStax A&P 2e — 17.9 The Endocrine Pancreas","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/17-9-the-endocrine-pancreas","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"HOME":{"name":"OpenStax A&P 2e — 1.5 Homeostasis","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/1-5-homeostasis","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"MITO":{"name":"OpenStax A&P 2e — 3.2 The Cytoplasm and Cellular Organelles","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/3-2-the-cytoplasm-and-cellular-organelles","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"NUCL":{"name":"OpenStax A&P 2e — 3.3 The Nucleus and DNA Replication","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/3-3-the-nucleus-and-dna-replication","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"MEMB":{"name":"OpenStax A&P 2e — 3.1 The Cell Membrane","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/3-1-the-cell-membrane","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"DIVI":{"name":"OpenStax A&P 2e — 3.5 Cell Growth and Division","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/3-5-cell-growth-and-division","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"}});
Object.assign(systems,{endo:"内分泌",cellworld:"細胞"});
Object.assign(goals,{"EN1":"ホルモンと内分泌器官","HO1":"体温調節","HO2":"血糖調節","CE1":"細胞小器官と細胞膜","CE2":"細胞分裂"});
organs.push(...[{"id":"endo-pituitary","name":"脳下垂体","reading":"のうかすいたい","region":"脳の下","system":"endo","levels":["からだの せいちょうなどに かかわる メッセージを おくる。","脳の下にあり、成長や他の内分泌器官の働きに関わるホルモンを分泌・放出する。","視床下部の調節を受ける。前葉は成長ホルモンや甲状腺刺激ホルモンなどを分泌し、後葉は視床下部で作られたホルモンを放出する。"],"sourceIds":["ENDO","HORM"],"relatedIds":["nerve-brain","endo-thyroid"],"version":1,"reviewStatus":"pending"},{"id":"endo-thyroid","name":"甲状腺","reading":"こうじょうせん","region":"首の前側","system":"endo","levels":["からだが エネルギーを つかう しくみを ちょうせつする。","首の前側にあり、甲状腺ホルモンが代謝や成長・発達の調節に関わる。","甲状腺ホルモンT3・T4は基礎代謝や発達に関わり、下垂体の甲状腺刺激ホルモンなどによって調節される。"],"sourceIds":["ENDO","HORM"],"relatedIds":["endo-pituitary","resp-trachea"],"version":1,"reviewStatus":"pending"},{"id":"endo-adrenal","name":"副腎","reading":"ふくじん","region":"左右の腎臓の上","system":"endo","levels":["からだの じょうたいに あわせて はたらく ホルモンを つくる。","腎臓の上にある器官。水分・塩分の調節や、体が変化に対応する働きに関わる。","副腎皮質はアルドステロンやコルチゾールなど、副腎髄質はアドレナリンなどを分泌する。腎臓とは別の器官である。"],"sourceIds":["ENDO","HORM"],"relatedIds":["ex-kidney","endo-pituitary"],"version":1,"reviewStatus":"pending"},{"id":"endo-islet","name":"すい臓のランゲルハンス島","reading":"すいぞうのらんげるはんすとう","region":"すい臓内の細胞集団","system":"endo","levels":["ちの なかの とうの りょうを ちょうせつする しくみ。","すい臓の細胞集団がインスリンやグルカゴンを分泌し、血糖の調節に関わる。","β細胞のインスリンは筋や脂肪組織へのグルコース取り込みなどを促し、α細胞のグルカゴンは肝臓からのグルコース供給を促す。"],"sourceIds":["GLUC"],"relatedIds":["digest-pancreas","digest-liver"],"version":1,"reviewStatus":"pending"},{"id":"cell-mito","name":"ミトコンドリア","reading":"みとこんどりあ","region":"細胞内の小器官","system":"cellworld","levels":["さいぼうが つかう エネルギーを つくる しくみ。","細胞が活動に使うATPを作る重要な場所。酸素を使ったエネルギー変換に関わる。","内膜のひだをクリステと呼ぶ。酸化的リン酸化によりATP産生に関わる。ATPは細胞質でも作られ、成熟赤血球にはミトコンドリアがない。"],"sourceIds":["MITO"],"relatedIds":["integrated-cell","circ-rbc"],"version":1,"reviewStatus":"pending"},{"id":"cell-nucleus","name":"細胞核","reading":"さいぼうかく","region":"多くの細胞の内部","system":"cellworld","levels":["さいぼうの はたらきに ひつような じょうほうを もつ。","多くの細胞でDNAを保管し、細胞の働きに必要な情報を利用する。成熟した赤血球には核がない。","核膜に囲まれた核にはDNAとタンパク質からなるクロマチンなどがあり、遺伝子発現やDNA複製に関わる。"],"sourceIds":["NUCL"],"relatedIds":["integrated-cell","circ-rbc"],"version":1,"reviewStatus":"pending"},{"id":"cell-membrane","name":"細胞膜","reading":"さいぼうまく","region":"細胞の外側","system":"cellworld","levels":["さいぼうの なかと そとを わける。","細胞の内外を区切り、物質の出入りを調節する。","リン脂質二重層と膜タンパク質などからなる。選択的透過性や受容体による情報伝達に関わる。"],"sourceIds":["MEMB"],"relatedIds":["integrated-cell","cell-nucleus"],"version":1,"reviewStatus":"pending"}]);
labs.push(...[{"id":"temperature","name":"体温を調節するしくみ","goal":"HO1","question":"体温が上がる方向の変化に対して、体はどのように反応する？","choices":["熱を逃がす働きが強まる","必ずさらに体温を上げる"],"answer":0,"states":["体温が上がる方向","体温が下がる方向"],"explanation":"体温が上がると発汗や皮膚血管の拡張などで熱を逃がす方向へ調節される。低下する方向では皮膚血管の収縮やふるえなどが熱を保つ方向に働く。変化を打ち消す調節を負のフィードバックという。","assumptions":"健康な体の代表的な反応を示す定性的なモデル。発熱・環境・個人差は省略。体温の予測や診断はしない。","sourceIds":["HOME"]},{"id":"glucose","name":"血糖を調節するしくみ","goal":"HO2","question":"血糖が上がる方向に変化したとき、低下させる方向に働くホルモンは？","choices":["インスリン","グルカゴン"],"answer":0,"states":["血糖が上がる方向","血糖が下がる方向"],"explanation":"血糖が高くなるとインスリンが分泌され、筋や脂肪組織の取り込み、肝臓などでの貯蔵を促す。低くなるとグルカゴンが肝臓からのグルコース供給を促す。これらの調節は血糖の変化を抑える方向に働く。","assumptions":"2つの代表的な調節方向を比べるモデル。実際は多くのホルモンや神経なども関わる。血糖値・食事量・薬の量・健康状態を計算しない。","sourceIds":["GLUC","HOME"]},{"id":"division","name":"細胞が増えるしくみ","goal":"CE2","question":"一般的な体細胞分裂の前に、遺伝情報はどうなる？","choices":["DNAが複製される","DNAは必ずなくなる"],"answer":0,"states":["DNA複製後・分裂前","分裂完了後"],"explanation":"分裂に備えてDNAが複製される。分裂では複製された染色体が分けられ、細胞質の分裂により2つの娘細胞ができる。すべての細胞が同じ頻度で分裂するわけではない。","assumptions":"正常な体細胞の代表的な有糸分裂の前後を比較。染色体の本数・実時間・分裂の各段階を描くモデルではない。","sourceIds":["NUCL","DIVI"]}]);
questions.push(...[{"id":"Q-REG-L1-01","level":1,"objectiveId":"EN1","type":"mc","stem":"せいちょうに かかわる ホルモンを だす きかんは？","answer":"脳下垂体","choices":["脳下垂体","胃","肺"],"explanation":"からだの せいちょうなどに かかわる メッセージを おくる。","hint":"からだの せいちょうなどに かかわる メッセージを おくる。","organId":"endo-pituitary","sourceIds":["ENDO","HORM"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L1-02","level":1,"objectiveId":"EN1","type":"mc","stem":"くびの まえに ある きかんは？","answer":"甲状腺","choices":["甲状腺","膀胱","大腿骨"],"explanation":"からだが エネルギーを つかう しくみを ちょうせつする。","hint":"からだが エネルギーを つかう しくみを ちょうせつする。","organId":"endo-thyroid","sourceIds":["ENDO","HORM"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L1-03","level":1,"objectiveId":"EN1","type":"mc","stem":"じんぞうの うえに ある きかんは？","answer":"副腎","choices":["副腎","肺胞","網膜"],"explanation":"からだの じょうたいに あわせて はたらく ホルモンを つくる。","hint":"からだの じょうたいに あわせて はたらく ホルモンを つくる。","organId":"endo-adrenal","sourceIds":["ENDO","HORM"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L1-04","level":1,"objectiveId":"HO2","type":"mc","stem":"ちの なかの とうを へらす ほうこうに はたらくのは？","answer":"インスリン","choices":["インスリン","グルカゴン","胆汁"],"explanation":"ちの なかの とうの りょうを ちょうせつする しくみ。","hint":"ちの なかの とうの りょうを ちょうせつする しくみ。","organId":"endo-islet","sourceIds":["GLUC"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L1-05","level":1,"objectiveId":"CE1","type":"mc","stem":"さいぼうで エネルギーづくりに かかわるのは？","answer":"ミトコンドリア","choices":["ミトコンドリア","食道","鼓膜"],"explanation":"さいぼうが つかう エネルギーを つくる しくみ。","hint":"さいぼうが つかう エネルギーを つくる しくみ。","organId":"cell-mito","sourceIds":["MITO"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L1-06","level":1,"objectiveId":"CE1","type":"mc","stem":"からだを つくる じょうほうを もつのは？","answer":"細胞核","choices":["細胞核","歯","腱"],"explanation":"さいぼうの はたらきに ひつような じょうほうを もつ。","hint":"さいぼうの はたらきに ひつような じょうほうを もつ。","organId":"cell-nucleus","sourceIds":["NUCL"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L1-07","level":1,"objectiveId":"CE1","type":"mc","stem":"さいぼうの なかと そとを わけるのは？","answer":"細胞膜","choices":["細胞膜","大腸","心臓"],"explanation":"さいぼうの なかと そとを わける。","hint":"さいぼうの なかと そとを わける。","organId":"cell-membrane","sourceIds":["MEMB"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L1-08","level":1,"objectiveId":"HO1","type":"mc","stem":"からだが あつくなると でるものは？","answer":"汗","choices":["汗","胆汁","骨"],"explanation":"体温が上がると発汗や皮膚血管の拡張などで熱を逃がす方向へ調節される。低下する方向では皮膚血管の収縮やふるえなどが熱を保つ方向に働く。変化を打ち消す調節を負のフィードバックという。","hint":"体温が上がると発汗や皮膚血管の拡張などで熱を逃がす方向へ調節される。低下する方向では皮膚血管の収縮やふるえなどが熱を保つ方向に働く。変化を打ち消す調節を負のフィードバックという。","organId":"sense-touch","sourceIds":["HOME"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L1-09","level":1,"objectiveId":"CE2","type":"mc","stem":"ひとつの さいぼうが ふえる しくみでは いくつになる？","answer":"2つ","choices":["2つ","0こ","100こ"],"explanation":"分裂に備えてDNAが複製される。分裂では複製された染色体が分けられ、細胞質の分裂により2つの娘細胞ができる。すべての細胞が同じ頻度で分裂するわけではない。","hint":"分裂に備えてDNAが複製される。分裂では複製された染色体が分けられ、細胞質の分裂により2つの娘細胞ができる。すべての細胞が同じ頻度で分裂するわけではない。","organId":"cell-nucleus","sourceIds":["NUCL","DIVI"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L2-01","level":2,"objectiveId":"EN1","type":"mc","stem":"脳の下にあり他の内分泌器官も調節する器官は？","answer":"脳下垂体","choices":["脳下垂体","大腸","胆のう"],"explanation":"脳の下にあり、成長や他の内分泌器官の働きに関わるホルモンを分泌・放出する。","hint":"脳の下にあり、成長や他の内分泌器官の働きに関わるホルモンを分泌・放出する。","organId":"endo-pituitary","sourceIds":["ENDO","HORM"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L2-02","level":2,"objectiveId":"EN1","type":"mc","stem":"甲状腺ホルモンが関わる働きは？","answer":"代謝や成長","choices":["代謝や成長","食べ物をかむ","血液を送るだけ"],"explanation":"首の前側にあり、甲状腺ホルモンが代謝や成長・発達の調節に関わる。","hint":"首の前側にあり、甲状腺ホルモンが代謝や成長・発達の調節に関わる。","organId":"endo-thyroid","sourceIds":["ENDO","HORM"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L2-03","level":2,"objectiveId":"EN1","type":"mc","stem":"副腎と腎臓はどんな関係？","answer":"別の器官","choices":["別の器官","同じ器官の別名","肺の一部"],"explanation":"腎臓の上にある器官。水分・塩分の調節や、体が変化に対応する働きに関わる。","hint":"腎臓の上にある器官。水分・塩分の調節や、体が変化に対応する働きに関わる。","organId":"endo-adrenal","sourceIds":["ENDO","HORM"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L2-04","level":2,"objectiveId":"HO2","type":"mc","stem":"血糖が下がる方向のとき肝臓からの糖供給を促すのは？","answer":"グルカゴン","choices":["グルカゴン","インスリン","胃酸"],"explanation":"すい臓の細胞集団がインスリンやグルカゴンを分泌し、血糖の調節に関わる。","hint":"すい臓の細胞集団がインスリンやグルカゴンを分泌し、血糖の調節に関わる。","organId":"endo-islet","sourceIds":["GLUC"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L2-05","level":2,"objectiveId":"CE1","type":"mc","stem":"ATP産生に重要な細胞小器官は？","answer":"ミトコンドリア","choices":["ミトコンドリア","胆のう","脊髄"],"explanation":"細胞が活動に使うATPを作る重要な場所。酸素を使ったエネルギー変換に関わる。","hint":"細胞が活動に使うATPを作る重要な場所。酸素を使ったエネルギー変換に関わる。","organId":"cell-mito","sourceIds":["MITO"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L2-06","level":2,"objectiveId":"CE1","type":"mc","stem":"多くの細胞でDNAを保管する場所は？","answer":"細胞核","choices":["細胞核","細胞の外側だけ","胃液"],"explanation":"多くの細胞でDNAを保管し、細胞の働きに必要な情報を利用する。成熟した赤血球には核がない。","hint":"多くの細胞でDNAを保管し、細胞の働きに必要な情報を利用する。成熟した赤血球には核がない。","organId":"cell-nucleus","sourceIds":["NUCL"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L2-07","level":2,"objectiveId":"CE1","type":"mc","stem":"細胞の内外の物質移動を調節する構造は？","answer":"細胞膜","choices":["細胞膜","骨格","鼓膜"],"explanation":"細胞の内外を区切り、物質の出入りを調節する。","hint":"細胞の内外を区切り、物質の出入りを調節する。","organId":"cell-membrane","sourceIds":["MEMB"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L2-08","level":2,"objectiveId":"HO1","type":"mc","stem":"体温が下がる方向に変化したときの代表的な反応は？","answer":"ふるえや皮膚血管の収縮","choices":["ふるえや皮膚血管の収縮","必ず発汗が増える","必ず皮膚血管が拡張する"],"explanation":"体温が上がると発汗や皮膚血管の拡張などで熱を逃がす方向へ調節される。低下する方向では皮膚血管の収縮やふるえなどが熱を保つ方向に働く。変化を打ち消す調節を負のフィードバックという。","hint":"体温が上がると発汗や皮膚血管の拡張などで熱を逃がす方向へ調節される。低下する方向では皮膚血管の収縮やふるえなどが熱を保つ方向に働く。変化を打ち消す調節を負のフィードバックという。","organId":"sense-touch","sourceIds":["HOME"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L2-09","level":2,"objectiveId":"CE2","type":"mc","stem":"一般的な体細胞分裂に先立って起こることは？","answer":"DNAの複製","choices":["DNAの複製","DNAが全部消える","すべての細胞が同時に分裂する"],"explanation":"分裂に備えてDNAが複製される。分裂では複製された染色体が分けられ、細胞質の分裂により2つの娘細胞ができる。すべての細胞が同じ頻度で分裂するわけではない。","hint":"分裂に備えてDNAが複製される。分裂では複製された染色体が分けられ、細胞質の分裂により2つの娘細胞ができる。すべての細胞が同じ頻度で分裂するわけではない。","organId":"cell-nucleus","sourceIds":["NUCL","DIVI"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L3-01","level":3,"objectiveId":"EN1","type":"mc","stem":"甲状腺刺激ホルモンを分泌するのは？","answer":"脳下垂体","choices":["脳下垂体","甲状腺","腎臓"],"explanation":"視床下部の調節を受ける。前葉は成長ホルモンや甲状腺刺激ホルモンなどを分泌し、後葉は視床下部で作られたホルモンを放出する。","hint":"視床下部の調節を受ける。前葉は成長ホルモンや甲状腺刺激ホルモンなどを分泌し、後葉は視床下部で作られたホルモンを放出する。","organId":"endo-pituitary","sourceIds":["ENDO","HORM"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L3-02","level":3,"objectiveId":"EN1","type":"mc","stem":"T3・T4が主に調節するのは？","answer":"基礎代謝など","choices":["基礎代謝など","胃液の機械的混合","関節の屈曲だけ"],"explanation":"甲状腺ホルモンT3・T4は基礎代謝や発達に関わり、下垂体の甲状腺刺激ホルモンなどによって調節される。","hint":"甲状腺ホルモンT3・T4は基礎代謝や発達に関わり、下垂体の甲状腺刺激ホルモンなどによって調節される。","organId":"endo-thyroid","sourceIds":["ENDO","HORM"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L3-03","level":3,"objectiveId":"EN1","type":"mc","stem":"アドレナリンを分泌する部位は？","answer":"副腎髄質","choices":["副腎髄質","副腎皮質のみ","網膜"],"explanation":"副腎皮質はアルドステロンやコルチゾールなど、副腎髄質はアドレナリンなどを分泌する。腎臓とは別の器官である。","hint":"副腎皮質はアルドステロンやコルチゾールなど、副腎髄質はアドレナリンなどを分泌する。腎臓とは別の器官である。","organId":"endo-adrenal","sourceIds":["ENDO","HORM"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L3-04","level":3,"objectiveId":"HO2","type":"mc","stem":"インスリンを分泌する細胞は？","answer":"β細胞","choices":["β細胞","α細胞","成熟赤血球"],"explanation":"β細胞のインスリンは筋や脂肪組織へのグルコース取り込みなどを促し、α細胞のグルカゴンは肝臓からのグルコース供給を促す。","hint":"β細胞のインスリンは筋や脂肪組織へのグルコース取り込みなどを促し、α細胞のグルカゴンは肝臓からのグルコース供給を促す。","organId":"endo-islet","sourceIds":["GLUC"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L3-05","level":3,"objectiveId":"CE1","type":"mc","stem":"ミトコンドリアの内膜のひだを何という？","answer":"クリステ","choices":["クリステ","柔毛","肺胞"],"explanation":"内膜のひだをクリステと呼ぶ。酸化的リン酸化によりATP産生に関わる。ATPは細胞質でも作られ、成熟赤血球にはミトコンドリアがない。","hint":"内膜のひだをクリステと呼ぶ。酸化的リン酸化によりATP産生に関わる。ATPは細胞質でも作られ、成熟赤血球にはミトコンドリアがない。","organId":"cell-mito","sourceIds":["MITO"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L3-06","level":3,"objectiveId":"CE1","type":"mc","stem":"成熟したヒトの赤血球の核は？","answer":"存在しない","choices":["存在しない","必ず2つある","すべての赤血球で同じ大きさの核がある"],"explanation":"核膜に囲まれた核にはDNAとタンパク質からなるクロマチンなどがあり、遺伝子発現やDNA複製に関わる。","hint":"核膜に囲まれた核にはDNAとタンパク質からなるクロマチンなどがあり、遺伝子発現やDNA複製に関わる。","organId":"cell-nucleus","sourceIds":["NUCL"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L3-07","level":3,"objectiveId":"CE1","type":"mc","stem":"細胞膜の基本構造は？","answer":"リン脂質二重層など","choices":["リン脂質二重層など","DNAだけ","骨のカルシウムだけ"],"explanation":"リン脂質二重層と膜タンパク質などからなる。選択的透過性や受容体による情報伝達に関わる。","hint":"リン脂質二重層と膜タンパク質などからなる。選択的透過性や受容体による情報伝達に関わる。","organId":"cell-membrane","sourceIds":["MEMB"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L3-08","level":3,"objectiveId":"HO1","type":"mc","stem":"変化を打ち消す方向の調節は？","answer":"負のフィードバック","choices":["負のフィードバック","正のフィードバックのみ","調節とは無関係"],"explanation":"体温が上がると発汗や皮膚血管の拡張などで熱を逃がす方向へ調節される。低下する方向では皮膚血管の収縮やふるえなどが熱を保つ方向に働く。変化を打ち消す調節を負のフィードバックという。","hint":"体温が上がると発汗や皮膚血管の拡張などで熱を逃がす方向へ調節される。低下する方向では皮膚血管の収縮やふるえなどが熱を保つ方向に働く。変化を打ち消す調節を負のフィードバックという。","organId":"sense-touch","sourceIds":["HOME"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"},{"id":"Q-REG-L3-09","level":3,"objectiveId":"CE2","type":"mc","stem":"通常の有糸分裂で複製された染色体はどうなる？","answer":"娘細胞へ分配される","choices":["娘細胞へ分配される","全部一方に集まる","必ず細胞外に放出される"],"explanation":"分裂に備えてDNAが複製される。分裂では複製された染色体が分けられ、細胞質の分裂により2つの娘細胞ができる。すべての細胞が同じ頻度で分裂するわけではない。","hint":"分裂に備えてDNAが複製される。分裂では複製された染色体が分けられ、細胞質の分裂により2つの娘細胞ができる。すべての細胞が同じ頻度で分裂するわけではない。","organId":"cell-nucleus","sourceIds":["NUCL","DIVI"],"contentVersion":1,"reviewStatus":"pending","course":"regulation"}]);

// Phase 2G — development and cell cycle
Object.assign(sources,{"LIFE":{"name":"NIH NICHD — About Pregnancy","url":"https://www.nichd.nih.gov/health/topics/pregnancy/conditioninfo","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"PLAC":{"name":"NIH NICHD — Human Placenta Project: How Does the Placenta Form?","url":"https://www.nichd.nih.gov/research/supported/human-placenta-project/how-does-placenta-form","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"EMBR":{"name":"OpenStax A&P 2e — Embryonic Development","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/28-2-embryonic-development","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"GROW":{"name":"OpenStax A&P 2e — Bone Formation and Development","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/6-4-bone-formation-and-development","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"AGE":{"name":"MedlinePlus — Aging changes in organs, tissue and cells","url":"https://www.medlineplus.gov/ency/article/004012.htm","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"AGEB":{"name":"MedlinePlus — Aging changes in the bones, muscles, joints","url":"https://www.medlineplus.gov/ency/article/004015.htm","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"MITOS":{"name":"OpenStax Biology 2e — The Cell Cycle","url":"https://openstax.org/books/biology-2e/pages/10-2-the-cell-cycle","checkedAt":"2026-12-07（本文確認・教材の専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"}});
Object.assign(systems,{life:"成長・発達"});
Object.assign(goals,{LF1:"生命の誕生と胎盤",LF2:"成長と加齢",LF3:"細胞分裂の段階"});
organs.push(...[{"id":"life-fertilization","name":"受精","reading":"じゅせい","system":"life","region":"受精のしくみ","levels":["たまごの さいぼうと せいしが ひとつに なり、はじまりの さいぼうが できる。","卵と精子が融合して受精卵ができる。受精卵は分裂を始める。","通常は卵管内で精子と卵が融合し、双方から遺伝情報を受け継ぐ。受精卵の分裂が発生につながる。"],"sourceIds":["LIFE","EMBR"],"relatedIds":["life-blastocyst","cell-nucleus"],"version":1,"reviewStatus":"pending"},{"id":"life-blastocyst","name":"胚盤胞","reading":"はいばんほう","system":"life","region":"発生の初期・子宮","levels":["さいぼうが ふえ、こきゅうや えいようを うけとる しくみの もとが できる。","受精卵が分裂して胚盤胞となり、子宮内膜に着床する。","胚盤胞の内部細胞塊は胚のもとになり、外側の細胞は胎盤の形成に関わる。着床は発生の重要な段階。"],"sourceIds":["PLAC","EMBR"],"relatedIds":["life-fertilization","life-placenta"],"version":1,"reviewStatus":"pending"},{"id":"life-placenta","name":"胎盤とへその緒","reading":"たいばんとへそのお","system":"life","region":"子宮内","levels":["おなかの なかの あかちゃんへ さんそや えいようを とどける しくみ。","胎盤で母体と胎児の間の物質交換が行われ、へその緒が胎児と胎盤をつなぐ。","母体と胎児の血液は通常直接混ざらず、胎盤を介して酸素や栄養素などを交換する。胎児の二酸化炭素などは母体側へ移る。"],"sourceIds":["LIFE","PLAC","EMBR"],"relatedIds":["life-blastocyst","circ-capillaries"],"version":1,"reviewStatus":"pending"},{"id":"life-growthplate","name":"骨端軟骨","reading":"こったんなんこつ","system":"life","region":"成長期の長い骨の端の近く","levels":["ほねの はしに ある しくみが、ほねが のびることに かかわる。","成長期の長い骨は、骨端軟骨で軟骨が増え、骨に置き換わることで長くなる。","骨端線付近の成長板で軟骨細胞が増殖・成熟し、骨組織に置換される。成長板の閉鎖後はその部位での長軸方向の成長が終わる。骨の再構築は続く。"],"sourceIds":["GROW"],"relatedIds":["bone-femur","endo-pituitary"],"version":1,"reviewStatus":"pending"},{"id":"life-growth","name":"人体の成長","reading":"じんたいのせいちょう","system":"life","region":"出生後・成長期から成人期","levels":["うまれてから からだは すこしずつ かわる。ひとりひとり ちがう はやさで そだつ。","出生後、骨・筋肉・神経などが発達する。思春期にはホルモンの働きも関わる。成長の時期や速さには個人差がある。","成長には細胞数・細胞の大きさ・組織の発達が関わる。ホルモン、遺伝、栄養、環境などが影響するため、外見や身長で発達の良否を判定しない。"],"sourceIds":["GROW","HORM","AGE"],"relatedIds":["life-growthplate","endo-pituitary","nerve-brain"],"version":1,"reviewStatus":"pending"},{"id":"life-aging","name":"加齢による変化","reading":"かれいによるへんか","system":"life","region":"成人期以降","levels":["としを かさねると からだも かわっていく。かわりかたは ひとりひとり ちがう。","年齢とともに筋肉や骨、感覚器などが変化することがある。変化の程度や時期は人によって異なる。","加齢に伴い骨密度や筋量などが低下する傾向があるが、生活・遺伝・健康状態によって差が大きい。加齢と疾患を同一視しない。"],"sourceIds":["AGE","AGEB"],"relatedIds":["life-growth","muscle-quadriceps","bone-femur"],"version":1,"reviewStatus":"pending"}]);
journeys.push(...[{"id":"life","name":"生命の誕生と成長","icon":"時","subtitle":"受精から成長・加齢まで","token":"life","nodes":[{"id":"fertilization","name":"受精","organId":"life-fertilization","text":"卵と精子が融合して受精卵ができる。受精卵は分裂を始める。","levels":["たまごの さいぼうと せいしが ひとつに なり、はじまりの さいぼうが できる。","卵と精子が融合して受精卵ができる。受精卵は分裂を始める。","通常は卵管内で精子と卵が融合し、双方から遺伝情報を受け継ぐ。受精卵の分裂が発生につながる。"]},{"id":"implantation","name":"着床","organId":"life-blastocyst","text":"受精卵が分裂して胚盤胞となり、子宮内膜に着床する。","levels":["さいぼうが ふえ、こきゅうや えいようを うけとる しくみの もとが できる。","受精卵が分裂して胚盤胞となり、子宮内膜に着床する。","胚盤胞の内部細胞塊は胚のもとになり、外側の細胞は胎盤の形成に関わる。着床は発生の重要な段階。"]},{"id":"fetus","name":"胎児期","organId":"life-placenta","text":"胎盤で母体と胎児の間の物質交換が行われ、へその緒が胎児と胎盤をつなぐ。","levels":["おなかの なかの あかちゃんへ さんそや えいようを とどける しくみ。","胎盤で母体と胎児の間の物質交換が行われ、へその緒が胎児と胎盤をつなぐ。","母体と胎児の血液は通常直接混ざらず、胎盤を介して酸素や栄養素などを交換する。胎児の二酸化炭素などは母体側へ移る。"]},{"id":"birth","name":"出生・乳児期","organId":"life-growth","text":"出生後は肺でガス交換を行うようになる。乳児期には体や感覚・運動の機能が発達する。","levels":["うまれると じぶんの はいで いきを する しくみが はたらきはじめる。","出生後は肺でガス交換を行うようになる。乳児期には体や感覚・運動の機能が発達する。","出生時には肺呼吸への移行と循環の変化が起こる。出生後の発達には個人差がある。"],"textOnly":true},{"id":"childhood","name":"成長期","organId":"life-growth","text":"出生後、骨・筋肉・神経などが発達する。思春期にはホルモンの働きも関わる。成長の時期や速さには個人差がある。","levels":["うまれてから からだは すこしずつ かわる。ひとりひとり ちがう はやさで そだつ。","出生後、骨・筋肉・神経などが発達する。思春期にはホルモンの働きも関わる。成長の時期や速さには個人差がある。","成長には細胞数・細胞の大きさ・組織の発達が関わる。ホルモン、遺伝、栄養、環境などが影響するため、外見や身長で発達の良否を判定しない。"]},{"id":"adulthood","name":"成人期","organId":"life-growth","text":"成人期にも組織の維持や修復が続く。","levels":["おとなに なっても からだは はたらきつづける。","成人期にも組織の維持や修復が続く。","成長板閉鎖後にも骨の再構築や細胞の更新が続く。器官の機能は変化し得る。"]},{"id":"aging","name":"加齢","organId":"life-aging","text":"年齢とともに筋肉や骨、感覚器などが変化することがある。変化の程度や時期は人によって異なる。","levels":["としを かさねると からだも かわっていく。かわりかたは ひとりひとり ちがう。","年齢とともに筋肉や骨、感覚器などが変化することがある。変化の程度や時期は人によって異なる。","加齢に伴い骨密度や筋量などが低下する傾向があるが、生活・遺伝・健康状態によって差が大きい。加齢と疾患を同一視しない。"]}],"cycle":false,"sourceIds":["LIFE","PLAC","EMBR","GROW","AGE"],"edges":[{"to":"implantation","kind":"time-order","from":"fertilization"},{"to":"fetus","kind":"time-order","from":"implantation"},{"to":"birth","kind":"time-order","from":"fetus"},{"to":"childhood","kind":"time-order","from":"birth"},{"to":"adulthood","kind":"time-order","from":"childhood"},{"to":"aging","kind":"time-order","from":"adulthood"}],"version":1,"reviewStatus":"pending"},{"id":"mitosis","name":"細胞分裂を追いかけよう","icon":"胞","subtitle":"DNAの準備から娘細胞まで","token":"mitosis","nodes":[{"id":"interphase","name":"間期（準備）","organId":"cell-nucleus","text":"間期のS期にDNAが複製される。","levels":["ぶんれつの まえに、いでんじょうほうを コピーする。","間期のS期にDNAが複製される。","G1期・S期・G2期を経て分裂に備える。S期にDNAが複製される。"],"stage":"コピー"},{"id":"prophase","name":"前期・前中期","organId":"cell-nucleus","text":"染色体が凝縮し、紡錘体が形成される。","levels":["コピーされた いでんじょうほうが まとまる。","染色体が凝縮し、紡錘体が形成される。","染色体が凝縮し、前中期には核膜が崩壊し紡錘体の微小管が動原体に結合する。"],"stage":"凝縮"},{"id":"metaphase","name":"中期","organId":"cell-nucleus","text":"複製された染色体が細胞中央に並ぶ。","levels":["せんしょくたいが まんなかに ならぶ。","複製された染色体が細胞中央に並ぶ。","姉妹染色分体が反対側の極につながり、染色体が赤道面に整列する。"],"stage":"整列"},{"id":"anaphase","name":"後期","organId":"cell-nucleus","text":"姉妹染色分体が分離し、細胞の反対側へ移動する。","levels":["コピーされた せんしょくたいが ふたてに わかれる。","姉妹染色分体が分離し、細胞の反対側へ移動する。","姉妹染色分体の結合が解除され、それぞれが娘染色体として両極へ移動する。"],"stage":"分離"},{"id":"telophase","name":"終期","organId":"cell-nucleus","text":"両側で核膜が形成され、染色体がほどける。","levels":["ふたつの かくが できる。","両側で核膜が形成され、染色体がほどける。","両極の染色体が脱凝縮し、核膜が再形成される。細胞質分裂は終期より前から始まることもある。"],"stage":"核の形成"},{"id":"cytokinesis","name":"細胞質分裂の完了","organId":"cell-nucleus","text":"細胞質が分かれ、通常2つの娘細胞ができる。","levels":["ふたつの さいぼうが できる。","細胞質が分かれ、通常2つの娘細胞ができる。","動物細胞では収縮環によるくびれが深まり細胞質が分離する。このモデルは正常な体細胞分裂の代表例。"],"stage":"2細胞"}],"cycle":false,"sourceIds":["MITOS"],"edges":[{"to":"prophase","kind":"time-order","from":"interphase"},{"to":"metaphase","kind":"time-order","from":"prophase"},{"to":"anaphase","kind":"time-order","from":"metaphase"},{"to":"telophase","kind":"time-order","from":"anaphase"},{"to":"cytokinesis","kind":"time-order","from":"telophase"}],"version":1,"reviewStatus":"pending"}]);
labs.push({"id":"bonegrowth","name":"骨が伸びるしくみ","goal":"LF2","question":"成長板が閉じたあと、その場所で骨は長くなる？","choices":["長軸方向の成長は終わる","ずっと同じ速さで伸びる"],"answer":0,"states":["成長板が開いている例","成長板が閉じた例"],"explanation":"成長板では軟骨細胞が増え、骨に置き換わることで長い骨が伸びる。閉鎖するとその部位での長軸方向の成長が終わるが、骨の再構築は続く。","assumptions":"定性的な成長板の比較。年齢・身長・成長の余地は推定しない。","sourceIds":["GROW"]});
questions.push(...[{"id":"Q-LIFE-L1-01","level":1,"objectiveId":"LF1","type":"mc","stem":"せいしと たまごの さいぼうが ひとつに なることは？","answer":"受精","choices":["受精","呼吸","消化"],"explanation":"たまごの さいぼうと せいしが ひとつに なり、はじまりの さいぼうが できる。","hint":"たまごの さいぼうと せいしが ひとつに なり、はじまりの さいぼうが できる。","organId":"life-fertilization","sourceIds":["LIFE","EMBR"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L1-02","level":1,"objectiveId":"LF1","type":"mc","stem":"おなかの なかの あかちゃんに さんそや えいようが とどく しくみは？","answer":"胎盤とへその緒","choices":["胎盤とへその緒","肺だけ","胃だけ"],"explanation":"おなかの なかの あかちゃんへ さんそや えいようを とどける しくみ。","hint":"おなかの なかの あかちゃんへ さんそや えいようを とどける しくみ。","organId":"life-placenta","sourceIds":["LIFE","PLAC","EMBR"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L1-03","level":1,"objectiveId":"LF2","type":"mc","stem":"からだが そだつ はやさは？","answer":"ひとによって ちがう","choices":["ひとによって ちがう","みんな おなじ","いつも かわらない"],"explanation":"うまれてから からだは すこしずつ かわる。ひとりひとり ちがう はやさで そだつ。","hint":"うまれてから からだは すこしずつ かわる。ひとりひとり ちがう はやさで そだつ。","organId":"life-growth","sourceIds":["GROW","HORM","AGE"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L1-04","level":1,"objectiveId":"LF2","type":"mc","stem":"ほねが のびる しくみに かかわるのは？","answer":"骨端軟骨","choices":["骨端軟骨","胃液","赤血球"],"explanation":"ほねの はしに ある しくみが、ほねが のびることに かかわる。","hint":"ほねの はしに ある しくみが、ほねが のびることに かかわる。","organId":"life-growthplate","sourceIds":["GROW"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L1-05","level":1,"objectiveId":"LF2","type":"mc","stem":"としを かさねた からだの かわりかたは？","answer":"ひとによって ちがう","choices":["ひとによって ちがう","ぜんいん おなじ","みためだけで わかる"],"explanation":"としを かさねると からだも かわっていく。かわりかたは ひとりひとり ちがう。","hint":"としを かさねると からだも かわっていく。かわりかたは ひとりひとり ちがう。","organId":"life-aging","sourceIds":["AGE","AGEB"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L1-06","level":1,"objectiveId":"LF3","type":"mc","stem":"ふつうの さいぼうぶんれつの あとに できる さいぼうは？","answer":"2つ","choices":["2つ","0こ","1つ"],"explanation":"正常な体細胞分裂の代表例では、複製した遺伝情報を分配し、2つの娘細胞ができる。","hint":"正常な体細胞分裂の代表例では、複製した遺伝情報を分配し、2つの娘細胞ができる。","organId":"cell-nucleus","sourceIds":["MITOS"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L2-01","level":2,"objectiveId":"LF1","type":"mc","stem":"胚盤胞が子宮内膜に定着することは？","answer":"着床","choices":["着床","受精","呼吸"],"explanation":"受精卵が分裂して胚盤胞となり、子宮内膜に着床する。","hint":"受精卵が分裂して胚盤胞となり、子宮内膜に着床する。","organId":"life-blastocyst","sourceIds":["PLAC","EMBR"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L2-02","level":2,"objectiveId":"LF1","type":"mc","stem":"胎盤が関わる主な働きは？","answer":"物質交換","choices":["物質交換","骨の伸長","食物の咀嚼"],"explanation":"胎盤で母体と胎児の間の物質交換が行われ、へその緒が胎児と胎盤をつなぐ。","hint":"胎盤で母体と胎児の間の物質交換が行われ、へその緒が胎児と胎盤をつなぐ。","organId":"life-placenta","sourceIds":["LIFE","PLAC","EMBR"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L2-03","level":2,"objectiveId":"LF2","type":"mc","stem":"成長期に長い骨が長くなる場所は？","answer":"骨端軟骨","choices":["骨端軟骨","骨の表面だけ","筋肉の中央"],"explanation":"成長期の長い骨は、骨端軟骨で軟骨が増え、骨に置き換わることで長くなる。","hint":"成長期の長い骨は、骨端軟骨で軟骨が増え、骨に置き換わることで長くなる。","organId":"life-growthplate","sourceIds":["GROW"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L2-04","level":2,"objectiveId":"LF2","type":"mc","stem":"出生後、肺で行われる働きは？","answer":"ガス交換","choices":["ガス交換","尿の生成","胆汁の産生"],"explanation":"出生後は肺でガス交換を行うようになる。乳児期には体や感覚・運動の機能が発達する。","hint":"出生後は肺でガス交換を行うようになる。乳児期には体や感覚・運動の機能が発達する。","organId":"life-growth","sourceIds":["LIFE","EMBR"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L2-05","level":2,"objectiveId":"LF3","type":"mc","stem":"染色体が細胞の中央に並ぶ段階は？","answer":"中期","choices":["中期","後期","終期"],"explanation":"複製された染色体が細胞中央に並ぶ。","hint":"複製された染色体が細胞中央に並ぶ。","organId":"cell-nucleus","sourceIds":["MITOS"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L2-06","level":2,"objectiveId":"LF3","type":"mc","stem":"姉妹染色分体が分離する段階は？","answer":"後期","choices":["後期","中期","間期"],"explanation":"姉妹染色分体が分離し、細胞の反対側へ移動する。","hint":"姉妹染色分体が分離し、細胞の反対側へ移動する。","organId":"cell-nucleus","sourceIds":["MITOS"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L3-01","level":3,"objectiveId":"LF1","type":"mc","stem":"受精によって受け継ぐ遺伝情報は？","answer":"卵と精子の双方から","choices":["卵と精子の双方から","肺からだけ","胎盤からだけ"],"explanation":"通常は卵管内で精子と卵が融合し、双方から遺伝情報を受け継ぐ。受精卵の分裂が発生につながる。","hint":"通常は卵管内で精子と卵が融合し、双方から遺伝情報を受け継ぐ。受精卵の分裂が発生につながる。","organId":"life-fertilization","sourceIds":["LIFE","EMBR"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L3-02","level":3,"objectiveId":"LF1","type":"mc","stem":"母体血液と胎児血液の関係は？","answer":"通常は直接混ざらず胎盤を介して交換","choices":["通常は直接混ざらず胎盤を介して交換","常に直接混ざる","物質交換は起こらない"],"explanation":"母体と胎児の血液は通常直接混ざらず、胎盤を介して酸素や栄養素などを交換する。胎児の二酸化炭素などは母体側へ移る。","hint":"母体と胎児の血液は通常直接混ざらず、胎盤を介して酸素や栄養素などを交換する。胎児の二酸化炭素などは母体側へ移る。","organId":"life-placenta","sourceIds":["LIFE","PLAC","EMBR"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L3-03","level":3,"objectiveId":"LF2","type":"mc","stem":"成長板が閉鎖するとどうなる？","answer":"その部位の長軸方向の成長が終わる","choices":["その部位の長軸方向の成長が終わる","骨の再構築もすべて停止する","骨が必ず短くなる"],"explanation":"骨端線付近の成長板で軟骨細胞が増殖・成熟し、骨組織に置換される。成長板の閉鎖後はその部位での長軸方向の成長が終わる。骨の再構築は続く。","hint":"骨端線付近の成長板で軟骨細胞が増殖・成熟し、骨組織に置換される。成長板の閉鎖後はその部位での長軸方向の成長が終わる。骨の再構築は続く。","organId":"life-growthplate","sourceIds":["GROW"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L3-04","level":3,"objectiveId":"LF2","type":"mc","stem":"加齢による骨密度・筋量の変化は？","answer":"低下する傾向があるが個人差が大きい","choices":["低下する傾向があるが個人差が大きい","すべての人が同じ速度で低下する","年齢だけで疾患を診断できる"],"explanation":"加齢に伴い骨密度や筋量などが低下する傾向があるが、生活・遺伝・健康状態によって差が大きい。加齢と疾患を同一視しない。","hint":"加齢に伴い骨密度や筋量などが低下する傾向があるが、生活・遺伝・健康状態によって差が大きい。加齢と疾患を同一視しない。","organId":"life-aging","sourceIds":["AGE","AGEB"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L3-05","level":3,"objectiveId":"LF3","type":"mc","stem":"DNAが複製されるのは？","answer":"間期のS期","choices":["間期のS期","後期","細胞質分裂完了後のみ"],"explanation":"G1期・S期・G2期を経て分裂に備える。S期にDNAが複製される。","hint":"G1期・S期・G2期を経て分裂に備える。S期にDNAが複製される。","organId":"cell-nucleus","sourceIds":["MITOS"],"contentVersion":1,"reviewStatus":"pending","course":"life"},{"id":"Q-LIFE-L3-06","level":3,"objectiveId":"LF3","type":"mc","stem":"終期に起こる代表的な変化は？","answer":"核膜が再形成される","choices":["核膜が再形成される","全DNAが消失する","染色体が中央に初めて並ぶ"],"explanation":"両極の染色体が脱凝縮し、核膜が再形成される。細胞質分裂は終期より前から始まることもある。","hint":"両極の染色体が脱凝縮し、核膜が再形成される。細胞質分裂は終期より前から始まることもある。","organId":"cell-nucleus","sourceIds":["MITOS"],"contentVersion":1,"reviewStatus":"pending","course":"life"}]);
Object.assign(sources,{"BIRTH":{"name":"MedlinePlus — Changes in the newborn at birth","url":"https://medlineplus.gov/ency/article/002395.htm","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"},"ADOLESC":{"name":"MedlinePlus — Adolescent development","url":"https://medlineplus.gov/ency/article/002003.htm","checkedAt":"2026-12-07（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"}});
organs.find(o=>o.id==='life-growth').sourceIds.push('ADOLESC');
journeys.find(j=>j.id==='life').sourceIds.push('BIRTH','ADOLESC');
questions.find(q=>q.id==='Q-LIFE-L2-04').sourceIds.push('BIRTH');
sources.MICROMUSCLE={"name":"OpenStax A&P 2e — 10.2 Skeletal Muscle","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/10-2-skeletal-muscle","checkedAt":"2026-12-08（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"};
sources.MICROBONE={"name":"OpenStax A&P 2e — 6.3 Bone Structure","url":"https://openstax.org/books/anatomy-and-physiology-2e/pages/6-3-bone-structure","checkedAt":"2026-12-08（本文確認・専門査読待ち）","rights":"事実参照のみ。文章・図版転載なし","reviewStatus":"pending"};
const crossMissions={
 "run": {
  "title": "走ると息が速くなるのはなぜ？",
  "summary": "筋肉・肺・心臓の協力を見つけよう。",
  "cover": "muscle-quadriceps",
  "context": "運動を続けていると、安静時より息が速くなることがあるね。体の中では何が起きているのかな？",
  "sources": [
   "RESP",
   "CIRC",
   "EXFLOW",
   "EXVENT"
  ],
  "steps": [
   {
    "title": "筋肉は何を必要とする？",
    "prompt": "持続的な運動中の筋肉は、安静時と比べて酸素をどう使うことが多い？",
    "choices": [
     "より多く使う",
     "まったく使わなくなる",
     "肺の中でだけ使う"
    ],
    "correct": 0,
    "explain": "持続的な運動では、働く筋肉のエネルギー需要が増え、酸素の利用も増える傾向があるよ。",
    "deep": "筋細胞はATPを使って収縮する。持続運動では酸素を利用する代謝も重要になる。運動の強さや個人差により応答は異なる。",
    "evidence": [
     [
      "muscle-quadriceps",
      "筋肉は収縮して体を動かす。"
     ],
     [
      "circ-capillaries",
      "細い血管から組織に酸素が届く。"
     ]
    ],
    "link": [
     "安静時と運動時を比べる",
     "lab/exercise"
    ],
    "id": "1"
   },
   {
    "title": "肺と心臓は何をする？",
    "prompt": "筋肉に酸素を届けるために、肺と心臓はどう協力する？",
    "choices": [
     "心臓が空気を吸い込む",
     "肺が血液に酸素を渡し、心臓が血液を送る",
     "肺が筋肉を直接動かす"
    ],
    "correct": 1,
    "explain": "肺胞で酸素が血液へ移り、心臓のポンプで酸素を含む血液が全身へ送られる。",
    "deep": "肺循環から戻った血液は左心房・左心室を通って体循環へ。換気や心拍出量は活動に合わせて調節される。",
    "evidence": [
     [
      "resp-alveoli",
      "肺胞で酸素と二酸化炭素を交換する。"
     ],
     [
      "circ-heart",
      "心臓は血液を循環させる。"
     ]
    ],
    "link": [
     "ガス交換の動きを見る",
     "motion/alveoli"
    ],
    "id": "2"
   },
   {
    "title": "協力の理由を説明しよう",
    "prompt": "走ると息や心拍が速くなることがある理由を、筋肉・肺・心臓をつないで説明すると？",
    "choices": [
     "心臓が食べ物を消化するから",
     "息をするたびに骨が伸びるから",
     "活動する筋肉への酸素供給や二酸化炭素の排出を支えるため"
    ],
    "correct": 2,
    "explain": "筋肉の活動に合わせて呼吸と血液循環が調節され、酸素を届け、二酸化炭素を取り除く働きを支えるよ。",
    "deep": "神経や体内の化学的な調節も関与する。ここでは一般的な傾向を扱い、心拍数・呼吸数の予測や健康判定はしない。",
    "evidence": [
     [
      "resp-lungs",
      "肺でガス交換を支える。"
     ],
     [
      "circ-rbc",
      "赤血球は酸素を運ぶ。"
     ],
     [
      "muscle-biceps",
      "筋肉はエネルギーを使って働く。"
     ]
    ],
    "link": [
     "赤血球になって旅する",
     "guided/blood"
    ],
    "id": "3"
   }
  ],
  "reflection": "筋肉・肺・心臓のうち一つの働きが変わると、ほかの器官はどう協力するだろう？",
  "key": "筋肉の活動に合わせ、呼吸と循環が酸素の供給・二酸化炭素の排出を支える。",
  "reviewStatus": "pending",
  "checkedAt": "2026-12-08"
 },
 "nutrition": {
  "title": "食べた養分は筋肉までどう届く？",
  "summary": "消化・吸収・血液の道をつなげよう。",
  "cover": "digest-small-intestine",
  "context": "食べたごはんは、そのまま筋肉に届くわけではないよ。でんぷんからできるブドウ糖の道を追ってみよう。",
  "sources": [
   "DIG",
   "CIRC",
   "GLUC"
  ],
  "steps": [
   {
    "title": "食べ物が変わる場所",
    "prompt": "ごはんに含まれるでんぷんは消化されると、吸収できるどんな物質になる？",
    "choices": [
     "赤血球",
     "ブドウ糖などの単糖",
     "骨のかたまり"
    ],
    "correct": 1,
    "explain": "でんぷんは消化によって小さな糖に分解され、最終的に主にブドウ糖として吸収されるよ。",
    "deep": "でんぷんの消化は口から始まり、小腸で進む。吸収されるのは消化された物質で、食べ物のかたまりではない。",
    "evidence": [
     [
      "digest-mouth",
      "かむことと消化液で消化が始まる。"
     ],
     [
      "digest-small-intestine",
      "消化が進み、養分の多くが吸収される。"
     ]
    ],
    "link": [
     "食べ物の旅で確かめる",
     "guided/food"
    ],
    "id": "1"
   },
   {
    "title": "小腸からどこへ？",
    "prompt": "小腸で吸収されたブドウ糖は、まず主にどの道を通って肝臓に届く？",
    "choices": [
     "気管を通る",
     "食道を逆向きに通る",
     "血液に入り、門脈を通る"
    ],
    "correct": 2,
    "explain": "小腸の壁から血液に入ったブドウ糖は、主に門脈を通って肝臓に届く。",
    "deep": "脂質の多くは別の経路（リンパ管）を通る。ここではブドウ糖を追う例であり、すべての養分が同じ道を通るわけではない。",
    "evidence": [
     [
      "digest-small-intestine",
      "柔毛などが吸収する表面を広げる。"
     ],
     [
      "digest-liver",
      "肝臓は養分の処理や貯蔵に関わる。"
     ]
    ],
    "link": [
     "柔毛の吸収モデルを見る",
     "motion/villi"
    ],
    "id": "2"
   },
   {
    "title": "筋肉に届く道をつなごう",
    "prompt": "吸収されたブドウ糖が筋肉に届く代表的な経路はどれ？",
    "choices": [
     "小腸 → 血液 → 肝臓 → 血液循環 → 筋肉",
     "小腸 → 気管 → 肺 → 筋肉",
     "小腸 → 食道 → 骨 → 筋肉"
    ],
    "correct": 0,
    "explain": "吸収されたブドウ糖は血液で肝臓に運ばれ、その後、血液循環を通じて筋肉などの組織に届く。",
    "deep": "この経路は概略で、心臓や肺を含む循環の一部を省略している。筋細胞への取り込みは活動やホルモンの調節にも関わる。",
    "evidence": [
     [
      "digest-liver",
      "肝臓は養分の貯蔵・供給に関わる。"
     ],
     [
      "circ-heart",
      "心臓は血液を循環させる。"
     ],
     [
      "muscle-quadriceps",
      "筋細胞は養分を利用する。"
     ]
    ],
    "link": [
     "血糖調節を確かめる",
     "lab/glucose"
    ],
    "id": "3"
   }
  ],
  "reflection": "食べ物の通り道と、吸収されたブドウ糖の通り道は、どこから違ってくるかな？",
  "key": "食べ物を消化し、小腸で吸収したブドウ糖は血液・肝臓・循環を経て筋肉などに運ばれる。",
  "reviewStatus": "pending",
  "checkedAt": "2026-12-08"
 },
 "heat": {
  "title": "暑いとき、体はどう熱を逃がす？",
  "summary": "神経・皮膚・血管の調節を調べよう。",
  "cover": "sense-touch",
  "context": "暑い場所にいると汗が出ることがあるね。体温が上がる方向の変化を、体はどのように調節するのかな？",
  "sources": [
   "HOME",
   "EXFLOW"
  ],
  "steps": [
   {
    "title": "変化を感じ取る",
    "prompt": "体温の調節に関わる情報を受け取り、体の反応を調節する中心はどこ？",
    "choices": [
     "大腸",
     "大腿骨",
     "脳の体温調節に関わる領域"
    ],
    "correct": 2,
    "explain": "皮膚や体内の温度の情報を受け、脳の体温調節に関わる領域が反応を調節する。",
    "deep": "視床下部を含む神経回路が体温の調節に関わる。皮膚だけの温度で体温を判断するわけではない。",
    "evidence": [
     [
      "sense-touch",
      "皮膚には温度などの変化を受け取る仕組みがある。"
     ],
     [
      "nerve-brain",
      "脳には体の働きを調節する領域がある。"
     ]
    ],
    "link": [
     "体温調節の実験を開く",
     "lab/temperature"
    ],
    "id": "1"
   },
   {
    "title": "皮膚から熱を逃がす",
    "prompt": "体温が上がる方向に変化したとき、熱を逃がす働きとして適切なのは？",
    "choices": [
     "汗が蒸発し、皮膚の血管が広がる方向の反応",
     "汗が凍り、骨が短くなる",
     "すべての血管が完全に閉じる"
    ],
    "correct": 0,
    "explain": "汗が蒸発すると熱が奪われる。皮膚の血管が広がると皮膚への血流が増え、熱を逃がしやすくなることがある。",
    "deep": "蒸発は湿度などの影響を受ける。外気温などの条件により皮膚からの熱放散は変わるため、必ず体温が下がるとは限らない。",
    "evidence": [
     [
      "sense-touch",
      "皮膚には汗腺や血管がある。"
     ],
     [
      "circ-capillaries",
      "血管は熱の移動にも関わる。"
     ]
    ],
    "link": [
     "体温調節の比較モデルを見る",
     "lab/temperature"
    ],
    "id": "2"
   },
   {
    "title": "調節のつながりを説明しよう",
    "prompt": "体温が上がる方向の変化を抑える仕組みを表す説明はどれ？",
    "choices": [
     "汗をかけばどんな暑さでも安全になる",
     "脳が情報を受け、汗や皮膚の血流を調節して熱を逃がす方向に働く",
     "皮膚は脳や血管と関係なく体温を一定にする"
    ],
    "correct": 1,
    "explain": "体の複数の仕組みが連携し、変化を小さくする方向に働く。暑さが強いと調節しきれないこともあるよ。",
    "deep": "負のフィードバックの代表例。これは学習用モデルであり、熱中症の予測や安全判定には使えない。実際に暑さを我慢する実験は行わない。",
    "evidence": [
     [
      "nerve-brain",
      "体温に関わる情報を調節する。"
     ],
     [
      "sense-touch",
      "汗の蒸発が熱を逃がす。"
     ],
     [
      "circ-capillaries",
      "皮膚の血流が熱の移動を助ける。"
     ]
    ],
    "link": [
     "体温の変化を比べ直す",
     "lab/temperature"
    ],
    "id": "3"
   }
  ],
  "reflection": "体温の変化を感じる仕組みと、熱を逃がす仕組みはどのようにつながるかな？",
  "key": "脳の調節・汗の蒸発・皮膚の血流が連携する。体温調節には限界がある。",
  "reviewStatus": "pending",
  "checkedAt": "2026-12-08"
 }
};
// v0.4.6: curriculum-linked recommendations, not a complete curriculum.
const learningBands=[
 {
  "id": "g4",
  "label": "小4",
  "title": "小学4年生",
  "subtitle": "骨と筋肉",
  "art": "assets/art/elbow-flex.webp",
  "level": 1,
  "ref": "小学校理科 第4学年 B(1) 人の体のつくりと運動",
  "source": "https://www.mext.go.jp/content/20211020-mxt_kyoiku02-100002607_05.pdf#page=57",
  "edition": "平成29年告示・解説",
  "units": [
   {
    "id": "bones",
    "title": "骨と関節",
    "goal": "体を支える骨と、曲がる場所を探そう。",
    "art": "assets/art/bone-body.webp",
    "steps": [
     {
      "route": "atlas/bone-elbow",
      "label": "関節の形を観察する"
     },
     {
      "route": "atlas/bone-femur",
      "label": "長い骨を観察する"
     },
     {
      "route": "lab/knee",
      "label": "ひざを動かす"
     }
    ],
    "alignmentStatus": "verified"
   },
   {
    "id": "muscles",
    "title": "筋肉と運動",
    "goal": "腕を曲げるとき、筋肉がどう働くか説明しよう。",
    "art": "assets/art/elbow-flex.webp",
    "steps": [
     {
      "route": "lab/elbow",
      "label": "ひじを曲げ伸ばしする"
     },
     {
      "route": "atlas/muscle-biceps",
      "label": "筋肉を観察する"
     },
     {
      "route": "atlas/muscle-triceps",
      "label": "反対側の筋肉を比べる"
     }
    ],
    "alignmentStatus": "verified"
   }
  ],
  "checkedAt": "2026-12-08",
  "alignmentStatus": "verified"
 },
 {
  "id": "g6",
  "label": "小6",
  "title": "小学6年生",
  "subtitle": "消化と血液",
  "art": "assets/art/digest.webp",
  "level": 2,
  "ref": "小学校理科 第6学年 B(1) 人の体のつくりと働き",
  "source": "https://www.mext.go.jp/content/20211020-mxt_kyoiku02-100002607_05.pdf#page=89",
  "edition": "平成29年告示・解説",
  "units": [
   {
    "id": "food",
    "title": "消化と吸収",
    "goal": "食べ物が通る順番と、養分が移る場所を説明しよう。",
    "art": "assets/art/digest.webp",
    "steps": [
     {
      "route": "guided/food",
      "label": "食べ物を追いかける"
     },
     {
      "route": "atlas/digest-small-intestine",
      "label": "小腸を観察する"
     },
     {
      "route": "lab/absorb",
      "label": "吸収する面の形を比べる"
     }
    ],
    "alignmentStatus": "verified"
   },
   {
    "id": "breathing",
    "title": "呼吸",
    "goal": "酸素と二酸化炭素がどこで移るか調べよう。",
    "art": "assets/art/resp.webp",
    "steps": [
     {
      "route": "journey/oxygen",
      "label": "酸素の旅をする"
     },
     {
      "route": "lab/breath",
      "label": "肺の動きを比べる"
     },
     {
      "route": "atlas/resp-alveoli",
      "label": "肺胞を観察する"
     }
    ],
    "alignmentStatus": "verified"
   },
   {
    "id": "blood",
    "title": "血液の循環",
    "goal": "心臓・肺・全身のつながりを説明しよう。",
    "art": "assets/art/blood.webp",
    "steps": [
     {
      "route": "guided/blood",
      "label": "赤血球になって旅する"
     },
     {
      "route": "atlas/circ-heart",
      "label": "心臓を観察する"
     },
     {
      "route": "lab/valve",
      "label": "弁の働きを確かめる"
     }
    ],
    "alignmentStatus": "verified"
   },
   {
    "id": "organs",
    "title": "排出と臓器の働き",
    "goal": "腎臓や肝臓などが生命を支えることを調べよう。",
    "art": "assets/art/micro-kidney.webp",
    "steps": [
     {
      "route": "atlas/ex-kidney",
      "label": "腎臓を観察する"
     },
     {
      "route": "atlas/digest-liver",
      "label": "肝臓を観察する"
     },
     {
      "route": "atlas/integrated-systems",
      "label": "器官のつながりを見る"
     }
    ],
    "alignmentStatus": "verified"
   }
  ],
  "checkedAt": "2026-12-08",
  "alignmentStatus": "verified"
 },
 {
  "id": "junior",
  "label": "中学",
  "title": "中学校 理科",
  "subtitle": "細胞と神経",
  "art": "assets/art/atlas-nerve-neuron.webp",
  "level": 3,
  "ref": "中学校理科 第2分野 (3) 生物の体のつくりと働き",
  "source": "https://www.mext.go.jp/content/20251029-mxt_kyoiku01-100002608.pdf#page=246",
  "edition": "平成29年告示・解説（総則編付録、令和6年一部改訂）",
  "units": [
   {
    "id": "cells",
    "title": "生物と細胞",
    "goal": "細胞のつくりと、部分ごとの働きを観察しよう。",
    "art": "assets/art/micro-cell.webp",
    "steps": [
     {
      "route": "atlas/integrated-cell",
      "label": "動物細胞を観察する"
     },
     {
      "route": "atlas/cell-mito",
      "label": "ミトコンドリアを調べる"
     },
     {
      "route": "atlas/cell-membrane",
      "label": "細胞膜を調べる"
     }
    ],
    "alignmentStatus": "verified"
   },
   {
    "id": "transport",
    "title": "生命を維持する働き",
    "goal": "取り入れた物質を運ぶ仕組みを関連付けよう。",
    "art": "assets/art/micro-alveoli.webp",
    "steps": [
     {
      "route": "guided/blood",
      "label": "血液の経路を組み立てる"
     },
     {
      "route": "lab/exercise",
      "label": "運動時の器官を比べる"
     },
     {
      "route": "atlas/ex-kidney",
      "label": "不要な物質の排出を調べる"
     }
    ],
    "alignmentStatus": "verified"
   },
   {
    "id": "response",
    "title": "刺激と反応",
    "goal": "刺激が伝わり、筋肉が動くまでの経路を考えよう。",
    "art": "assets/art/atlas-nerve-neuron.webp",
    "steps": [
     {
      "route": "journey/nerve",
      "label": "神経の信号を追う"
     },
     {
      "route": "lab/reflex",
      "label": "反射と意識した運動を比べる"
     },
     {
      "route": "atlas/sense-eye",
      "label": "感覚器を観察する"
     }
    ],
    "alignmentStatus": "verified"
   }
  ],
  "checkedAt": "2026-12-08",
  "alignmentStatus": "verified"
 },
 {
  "id": "senior",
  "label": "高校",
  "title": "高校 生物基礎・発展",
  "subtitle": "体の調節",
  "art": "assets/art/zoom-cell.webp",
  "level": 3,
  "ref": "高等学校 生物基礎 (2) ヒトの体の調節",
  "source": "https://www.mext.go.jp/content/20230721-mxt_kyoikujinzai02-000033067_06.pdf#page=120",
  "edition": "平成30年告示",
  "units": [
   {
    "id": "regulation",
    "title": "神経系・内分泌系による調節",
    "goal": "血糖や体温の変化に対する調節を説明しよう。",
    "art": "assets/art/atlas-endo-islet.webp",
    "steps": [
     {
      "route": "lab/glucose",
      "label": "血糖の調節を比べる"
     },
     {
      "route": "lab/temperature",
      "label": "体温の調節を比べる"
     },
     {
      "route": "atlas/nerve-synapse",
      "label": "情報の伝達を観察する"
     }
    ],
    "alignmentStatus": "verified"
   },
   {
    "id": "immune",
    "title": "免疫",
    "goal": "異物を見分ける仕組みと防御の流れを考えよう。",
    "art": "assets/art/atlas-immune-macrophage.webp",
    "steps": [
     {
      "route": "journey/immune",
      "label": "免疫の旅をする"
     },
     {
      "route": "lab/immunity",
      "label": "抗体と抗原を比べる"
     },
     {
      "route": "atlas/immune-macrophage",
      "label": "食作用を観察する"
     }
    ],
    "alignmentStatus": "verified"
   },
   {
    "id": "division",
    "title": "細胞分裂（発展）",
    "goal": "染色体が分配される過程を順に説明しよう。",
    "art": "assets/art/zoom-cell.webp",
    "steps": [
     {
      "route": "journey/mitosis",
      "label": "細胞分裂を追う"
     },
     {
      "route": "lab/division",
      "label": "分裂の前後を比べる"
     },
     {
      "route": "atlas/cell-nucleus",
      "label": "核を観察する"
     }
    ],
    "alignmentStatus": "recommended"
   }
  ],
  "checkedAt": "2026-12-08",
  "alignmentStatus": "verified"
 }
];
const worksheets=[
 {
  "id": "kd-food-route",
  "lessonId": "kd-food",
  "label": "食べ物の経路",
  "routes": [
   [
    "guided/food",
    "食べ物を追いかける"
   ],
   [
    "journey/food",
    "経路を見直す"
   ],
   [
    "motion/villi",
    "柔毛の動きを観察する"
   ]
  ],
  "art": "assets/art/digest.webp",
  "goal": "食べ物が通る道と養分の行き先を考えよう。"
 },
 {
  "id": "kd-blood-route",
  "lessonId": "kd-blood",
  "label": "赤血球の経路",
  "routes": [
   [
    "guided/blood",
    "赤血球になって旅する"
   ],
   [
    "journey/blood",
    "経路を見直す"
   ],
   [
    "motion/heart",
    "心臓の動きを見る"
   ],
   [
    "motion/alveoli",
    "肺胞の動きを見る"
   ]
  ],
  "art": "assets/art/blood.webp",
  "goal": "全身と肺をめぐる道を組み立てよう。"
 },
 {
  "id": "kd-combine-why",
  "lessonId": "kd-combine",
  "label": "器官のつながり",
  "routes": [
   [
    "lab/exercise",
    "運動時の変化を比べる"
   ]
  ],
  "art": "assets/art/exercise-muscle-capillaries.webp",
  "goal": "筋肉が働くときの器官のつながりを考えよう。"
 },
 {
  "id": "kd-digest-observe",
  "lessonId": "kd-food",
  "label": "消化のしくみ",
  "art": "assets/art/digest.webp",
  "goal": "食べ物が通る器官と、消化を助ける器官を見分けよう。",
  "routes": [
   [
    "atlas/digest-mouth",
    "口を観察する"
   ],
   [
    "atlas/digest-stomach",
    "胃を観察する"
   ],
   [
    "atlas/digest-liver",
    "肝臓を観察する"
   ],
   [
    "atlas/digest-pancreas",
    "すい臓を観察する"
   ]
  ]
 },
 {
  "id": "kd-absorption",
  "lessonId": "kd-food",
  "label": "養分の吸収",
  "art": "assets/art/zoom-villi.webp",
  "goal": "小腸の内側の形と、養分が吸収されるしくみを確かめよう。",
  "routes": [
   [
    "lab/absorb",
    "柔毛のモデルで比べる"
   ],
   [
    "motion/villi",
    "柔毛の動きを見る"
   ],
   [
    "atlas/digest-small-intestine",
    "小腸を観察する"
   ]
  ]
 },
 {
  "id": "kd-gas-exchange",
  "lessonId": "kd-blood",
  "label": "酸素と二酸化炭素",
  "art": "assets/art/zoom-alveoli.webp",
  "goal": "肺胞と血液の間で何が移動するかを見てみよう。",
  "routes": [
   [
    "journey/oxygen",
    "酸素の旅をする"
   ],
   [
    "motion/alveoli",
    "肺胞の動きを見る"
   ],
   [
    "lab/breath",
    "肺がふくらむしくみを試す"
   ]
  ]
 },
 {
  "id": "kd-vessel-compare",
  "lessonId": "kd-blood",
  "label": "心臓と血管",
  "art": "assets/art/zoom-heart.webp",
  "goal": "心臓の弁と、動脈・静脈・毛細血管の働きを比べよう。",
  "routes": [
   [
    "lab/valve",
    "心臓のポンプを試す"
   ],
   [
    "atlas/circ-arteries",
    "動脈を観察する"
   ],
   [
    "atlas/circ-veins",
    "静脈を観察する"
   ],
   [
    "atlas/circ-capillaries",
    "毛細血管を観察する"
   ]
  ]
 },
 {
  "id": "kd-transport-mission",
  "lessonId": "kd-combine",
  "label": "養分と酸素を届ける",
  "art": "assets/art/exercise-muscle-capillaries.webp",
  "goal": "消化・呼吸・循環がつながる理由を考えよう。",
  "routes": [
   [
    "cross/nutrition",
    "養分のなぞを解く"
   ],
   [
    "cross/run",
    "運動のなぞを解く"
   ],
   [
    "lab/exercise",
    "運動中の変化を比べる"
   ]
  ]
 }
];
const quizRevisions={"Q-L1-01":{"choices":["口","食道","胃"],"hint":"かんで だ液と まぜる ばしょだよ。","explanation":"口で食べ物をかみ、だ液と混ぜてから飲み込むよ。"},"Q-L1-02":{"choices":["歯","舌だけ","くちびるだけ"],"hint":"かたい ところで たべものを かみくだくよ。","explanation":"歯で食べ物を細かくすると、飲み込みやすくなり、消化液と触れる面も増えるよ。"},"Q-L1-03":{"choices":["小腸","胃","大腸"],"hint":"消化された 養分を 血液などへ わたすよ。","explanation":"小腸の内側には柔毛があり、消化された養分の多くを取り込むよ。"},"Q-L1-08":{"choices":["肺","横隔膜","気管"],"hint":"胸の中で 空気が 入る ふくろのような 器官だよ。","explanation":"息を吸うと胸の中が広がり、肺に空気が入ってふくらむよ。"},"Q-L1-09":{"choices":["酸素","二酸化炭素","窒素"],"hint":"からだの 細胞が 養分を 利用するときに つかう 気体だよ。","explanation":"肺では空気中の酸素が血液に移るよ。二酸化炭素は主に血液から肺へ移るよ。","stem":"肺で 空気から 血液に とりこむ 気体は？"},"Q-L1-12":{"choices":["二酸化炭素","酸素","窒素"],"hint":"からだの 細胞が はたらくと できる 気体だよ。","explanation":"吐く息には酸素や窒素も含まれるけれど、体でできた二酸化炭素を肺から外へ出すよ。","stem":"体の 中で できて、息を はくときに 外へ 出す 気体は？"},"Q-L1-13":{"choices":["心臓","血管","肺"],"hint":"ちぢむ 動きを くりかえし、血液を おしだすよ。","explanation":"心臓の筋肉が収縮して血液を送り出す。血管は血液の通り道だよ。"},"Q-L1-15":{"choices":["赤血球","白血球","血小板"],"hint":"赤い 色の もとになる 物質が 酸素と くっつくよ。","explanation":"赤血球はヘモグロビンで酸素を運ぶ。白血球は体を守り、血小板は出血を止める働きに関わるよ。"},"Q-L1-19":{"choices":["腎臓","ぼうこう","尿管"],"hint":"血液から いらない ものなどを とりのぞくよ。","explanation":"腎臓で尿がつくられる。尿管は尿を運び、ぼうこうは尿をためるよ。"},"Q-L1-20":{"choices":["血液","だ液","消化液"],"hint":"からだじゅうの 血管の 中を めぐるよ。","explanation":"血液は酸素や吸収された養分を全身の細胞へ運ぶよ。"},"Q-L1-21":{"choices":["細胞","器官","組織"],"hint":"小さな ひとつひとつが 集まって からだを つくるよ。","explanation":"細胞が集まって組織をつくり、組織が組み合わさって器官をつくるよ。"},"Q-L1-24":{"choices":["べつの ところが つながって はたらく","同じ器官だけで はたらく","おたがいに 関係なく はたらく"],"hint":"取りこんだ 養分と 酸素は 血液で 運ばれるよ。","explanation":"消化器で養分を取り込み、肺で酸素を取り込む。血液がそれらを全身へ届けるよ。"},"Q-L2-01":{"choices":["食べ物を胃へ送る","食べ物を胃にためる","養分の多くを吸収する"],"hint":"飲み込んだ食べ物は管を通って移動するよ。","explanation":"食道は筋肉のぜん動で食べ物を胃へ運ぶ。胃は内容物を混ぜ、小腸は養分の多くを吸収する。"},"Q-L2-02":{"choices":["口","食道","胃"],"hint":"飲み込む前に歯でかむ場所を考えよう。","explanation":"口では歯と舌が食べ物を細かくしてだ液と混ぜる。食道は食べ物を運ぶ管だよ。"},"Q-L2-03":{"choices":["血液やリンパ","消化管の中をそのまま移動","血液だけ（リンパを通る養分はない）"],"hint":"吸収された物質は小腸の壁を越えて体内へ入る。","explanation":"糖やアミノ酸などは主に血液へ、長鎖脂質の多くはリンパ管へ入り、やがて血液を通して運ばれる。"},"Q-L2-07":{"choices":["気管支","気管","肺胞"],"hint":"肺に入る前の一本の管が左右に分かれた先だよ。","explanation":"気管から分かれる気管支は肺内でさらに枝分かれし、その先に気体交換を行う肺胞がある。"},"Q-L2-08":{"choices":["下がる","上がる","動かない"],"hint":"胸の中を広くするには、底にある筋肉はどちらへ動く？","explanation":"吸気時には横隔膜が収縮して下がり、胸腔が広がって肺に空気が入る。"},"Q-L2-09":{"choices":["肺胞から血液へ","血液から肺胞へ","肺胞と血液の間を移動しない"],"hint":"吸い込んだ空気の酸素は、全身へどう運ばれる？","explanation":"通常の肺で酸素は肺胞から血液へ移り、二酸化炭素は血液から肺胞へ移る。"},"Q-L2-12":{"choices":["酸素","二酸化炭素","肺を通っても酸素量は変わらない"],"hint":"肺胞から血液に移る気体を考えよう。","explanation":"通常、肺を出る血液は入る血液より酸素が多く、二酸化炭素が少ない。","stem":"通常、肺に入る血液より肺を出る血液で増える気体は？"},"Q-L2-13":{"choices":["心臓","動脈","肺"],"hint":"全身と肺への流れをつくる筋肉のポンプだよ。","explanation":"心臓は収縮して血液を送り出す。動脈はその血液を運ぶ通り道。"},"Q-L2-14":{"choices":["動脈","静脈","毛細血管"],"hint":"血管の名前は酸素量ではなく心臓との流れる向きで決まる。","explanation":"動脈は心臓から出る血液を運ぶ。静脈は心臓へ戻す。毛細血管では組織との物質交換が行われる。"},"Q-L2-15":{"choices":["酸素を運ぶ","異物を取り込む","血液を固める働きを助ける"],"hint":"赤血球に多いヘモグロビンが結びつく気体は何？","explanation":"赤血球は酸素輸送を担う。異物の処理は白血球、止血は血小板などが関わる。"},"Q-L2-19":{"choices":["腎臓","ぼうこう","尿管"],"hint":"尿をためる場所とつくる場所は別だよ。","explanation":"腎臓は血液をろ過し、必要な水や物質を戻すなどして尿をつくる。ぼうこうに尿がたまる。"},"Q-L2-20":{"choices":["細胞","消化管の内腔","血管の中だけ"],"hint":"届けられた酸素や養分は器官をつくる小さな単位で使われる。","explanation":"全身の細胞が養分を利用して活動する。多くの細胞は酸素も使ってATPを産生する。","stem":"血液で届けられた養分や酸素を使い、生命活動を行う基本単位は？"},"Q-L2-21":{"choices":["別のしくみ","同じしくみ","どちらも消化管でつくられる"],"hint":"便は消化管の内容物、尿は血液からできるよ。","explanation":"便は消化・吸収されなかったものなどが消化管から出るもの。尿は腎臓で血液をろ過・調整してできる。"},"Q-L2-24":{"choices":["小腸は養分、肺は酸素の取り入れに関係する","小腸は酸素、肺は養分を取り入れる","小腸と肺はどちらも養分を吸収する"],"hint":"食べ物の成分を取り込む場所と空気中の気体を取り込む場所を思い出そう。","explanation":"小腸で吸収した養分と肺で取り入れた酸素は、血液などを介して全身へ運ばれる。"},"Q-L3-02":{"choices":["脂質の乳化を助ける","脂質を直接分解する酵素である","胃酸をつくる"],"hint":"油の大きな粒を小さな粒に分散させることを考えよう。","explanation":"胆汁の胆汁酸などが脂質の乳化を助け、リパーゼが働きやすくする。胆汁自体は消化酵素ではない。"},"Q-L3-03":{"choices":["リンパ管","小腸の毛細血管へすべて直接入る","消化管の内腔にとどまる"],"hint":"吸収された長鎖脂質はキロミクロンとなって移動することが多い。","explanation":"長鎖脂質の多くは小腸上皮でキロミクロンとなり、乳び管を経てリンパから血液へ入る。"},"Q-L3-07":{"choices":["細気管支","気管","肺静脈"],"hint":"気管支より細い枝で、空気が通る。","explanation":"細気管支は気道の末梢にあり、その先に肺胞がある。肺静脈は血液を運ぶ。"},"Q-L3-08":{"choices":["増える","減る","一定"],"hint":"横隔膜の収縮で胸腔の底が下がる。","explanation":"胸腔容積が増えることで肺が膨らみ、肺胞内圧が外気圧より低くなって空気が流入する。"},"Q-L3-09":{"choices":["分圧差に従う拡散","膜を通るATP依存の能動輸送","肺胞壁を筋肉が押して気体を移す"],"hint":"気体は分圧の高い側から低い側へ正味で移動する。","explanation":"肺胞と毛細血管の薄い壁を通り、酸素と二酸化炭素がそれぞれ分圧差に従って拡散する。"},"Q-L3-12":{"choices":["肺胞から血液へ","血液から肺胞へ","正味の移動は起こらない"],"hint":"酸素は自分自身の分圧の差に従う。","explanation":"肺胞の酸素分圧が血液より高いとき、酸素は正味として肺胞から血液へ拡散する。"},"Q-L3-15":{"choices":["ヘモグロビン","アルブミン","フィブリノゲン"],"hint":"赤血球の赤い色に関係するタンパク質。","explanation":"ヘモグロビンは酸素と可逆的に結合して運ぶ。アルブミンは血漿の主要タンパク質で、フィブリノゲンは凝固に関わる。"},"Q-L3-19":{"choices":["糸球体","集合管","尿管"],"hint":"毛細血管が集まった腎小体の内部だよ。","explanation":"糸球体の毛細血管から水や小さな溶質がろ過され、尿細管で再吸収・分泌によって調整される。"},"Q-L3-20":{"choices":["細胞呼吸","乳酸発酵のみ","タンパク質合成そのもの"],"hint":"酸素は電子伝達系で利用される。","explanation":"酸素を利用する細胞呼吸では栄養素の化学エネルギーからATPを産生する。","stem":"多くの細胞で酸素を使いATPを産生する主な仕組みは？"},"Q-L3-21":{"choices":["組織から血液へ","血液から組織へ","正味の移動はない"],"hint":"活動する細胞は二酸化炭素を生じる。","explanation":"通常の組織では二酸化炭素分圧が血液より高くなり、二酸化炭素が血液へ正味で拡散する。","stem":"通常、活動する組織と血液の間で二酸化炭素は正味としてどちらへ移動する？"},"Q-MOTION-L1-03":{"choices":["肘関節","肩関節","手首の関節"],"hint":"うでの 真ん中に ある つなぎめだよ。","explanation":"肘関節で上腕と前腕が曲げ伸ばしできる。肩関節や手首は別の場所だよ。"},"Q-MOTION-L1-06":{"choices":["腱","靭帯","関節軟骨"],"hint":"筋肉と骨の間で、引く力を伝える部分だよ。","explanation":"腱は筋肉が縮む力を骨へ伝える。靭帯は主に骨と骨をつなぎ、関節を支えるよ。"},"Q-MOTION-L2-03":{"choices":["関節","腱","靭帯"],"hint":"二つの骨の位置関係が変わる場所を考えよう。","explanation":"関節は骨と骨がつながる部分。腱は筋肉の力を伝え、靭帯は関節の安定に関わる。","stem":"骨と骨がつながり、曲げ伸ばしできる部分を何という？"},"Q-MOTION-L3-06":{"choices":["筋の張力を骨などへ伝える","関節で骨と骨を主につなぐ","関節面を覆って摩擦を減らす"],"hint":"筋肉が縮んで生じた力を骨に届ける。","explanation":"腱は筋の張力を骨などへ伝える。靭帯は主に骨と骨をつなぎ、関節軟骨は摩擦を減らす。"},"Q-MOTION-L1-07":{"choices":["ももの ほねと すねの ほねの つなぎめ","股関節だけ","足首の関節だけ"],"hint":"太ももとすねの間のつなぎめだよ。","explanation":"膝を曲げると太ももの骨とすねの骨の角度が変わるよ。"},"Q-MOTION-L1-08":{"choices":["まえがわ","うしろがわ","どちらも いつも 同じように はたらく"],"hint":"ひざを のばす 筋肉は 太ももの 前と後ろの どちら？","explanation":"膝を伸ばすときは前側の大腿四頭筋が主に働くよ。"},"Q-NERVE-L1-01":{"choices":["脳","脊髄だけ","感覚受容器だけ"],"hint":"頭の骨に守られているよ。","explanation":"脳は感覚の情報を処理し、考えたり運動を調節したりするよ。"},"Q-NERVE-L1-02":{"choices":["脊髄","末梢神経だけ","脳そのもの"],"hint":"背骨の内側にあり、脳とつながる。","explanation":"脊髄は脳と体の信号の通り道になり、反射にも関わるよ。"},"Q-NERVE-L1-03":{"choices":["感覚受容器","運動神経","筋肉"],"hint":"刺激を 最初に 受け取る ところだよ。","explanation":"感覚受容器は圧力や温度などの刺激を受け取り、神経に情報を伝える。"},"Q-NERVE-L1-04":{"choices":["神経細胞","筋細胞","皮膚の表面の細胞"],"hint":"体の各部と脳の間で信号を伝えるよ。","explanation":"神経細胞は信号を受け取り、他の細胞に伝える働きを持つよ。","stem":"体の しらせを すばやく 伝える さいぼうは？"},"Q-NERVE-L1-05":{"choices":["きんにくが はたらく","筋肉は信号を受け取らない","必ず骨が自分で縮む"],"hint":"骨を動かす力はどこから生まれる？","explanation":"運動神経からの信号が骨格筋に伝わると、筋肉が収縮して骨を動かせるよ。","stem":"運動神経からの信号が 骨格筋に とどくと、どんな はたらきが おこる？"},"Q-NERVE-L2-01":{"choices":["脳と脊髄","脳と末梢神経","脊髄と末梢神経"],"hint":"信号の処理や反射を担う、体の中枢にあたる部分。","explanation":"中枢神経系は脳と脊髄。末梢神経系はそれらと体の各部をつなぐ。"},"Q-NERVE-L2-02":{"choices":["感覚神経","運動神経","感覚受容器だけで信号を送らない"],"hint":"刺激が生じた場所から脳・脊髄へ向かう。","explanation":"感覚神経は感覚受容器から中枢へ情報を伝える。運動神経は中枢から筋肉などへ信号を伝える。"},"Q-NERVE-L2-03":{"choices":["シナプス","軸索の中央","細胞核"],"hint":"信号を次の細胞へ受け渡す場所。","explanation":"シナプスでは神経細胞から別の細胞へ信号が伝わる。化学シナプスでは神経伝達物質が関わる。"},"Q-NERVE-L2-04":{"choices":["筋肉などへ信号を伝える","感覚器から中枢へ情報を運ぶ","筋肉を直接押して骨を動かす"],"hint":"中枢から筋肉へ向かう信号を考えよう。","explanation":"運動神経は筋肉などへ信号を伝える。感覚神経は中枢へ情報を伝える。"},"Q-NERVE-L3-02":{"choices":["軸索","樹状突起","細胞核"],"hint":"神経細胞の細胞体から長く伸びる突起。","explanation":"軸索は活動電位を遠くまで伝える。樹状突起は多くの場合、他の細胞から信号を受け取る。"},"Q-NERVE-L3-03":{"choices":["神経伝達物質","膜を通って移動する赤血球","DNA"],"hint":"シナプス前終末から放出され、次の細胞の受容体に結合する。","explanation":"化学シナプスでは神経伝達物質が放出され、受容体に作用して次の細胞の活動に影響する。"},"Q-IMMUNE-L1-01":{"choices":["マクロファージ","形質細胞","赤血球"],"hint":"大きな食細胞の一つで、異物を取り込む。","explanation":"マクロファージは異物などを貪食する。形質細胞は抗体を分泌する。","stem":"ばいきんなどを とりこむ 大きな 食細胞の 一しゅは？"},"Q-IMMUNE-L1-02":{"choices":["好中球","形質細胞","赤血球"],"hint":"感染の初期に集まり、細菌などを取り込む白血球。","explanation":"好中球は感染部位に集まり、細菌などを貪食する。赤血球は酸素を運ぶ。","stem":"細菌が 入った場所に 早く集まって とりこむ 白血球の 一しゅは？"},"Q-IMMUNE-L1-03":{"choices":["樹状細胞","赤血球","血小板"],"hint":"異物の情報をT細胞へ見せる働きに関わる。","explanation":"樹状細胞は抗原を取り込み、その情報をT細胞に提示する代表的な細胞だよ。"},"Q-IMMUNE-L1-04":{"choices":["ヘルパーT細胞","形質細胞","赤血球"],"hint":"他の免疫細胞の働きを調節するT細胞だよ。","explanation":"ヘルパーT細胞はB細胞などの働きを助ける。形質細胞は抗体を分泌する。"},"Q-IMMUNE-L1-05":{"choices":["形質細胞","好中球","赤血球"],"hint":"B細胞の一部が変化してできる細胞だよ。","explanation":"形質細胞は活性化したB細胞から生じ、抗体をたくさん分泌する。"},"Q-IMMUNE-L2-01":{"choices":["マクロファージと好中球","形質細胞と赤血球","ヘルパーT細胞と形質細胞"],"hint":"異物を細胞の中へ取り込む食細胞を選ぼう。","explanation":"マクロファージと好中球は貪食を行う。形質細胞は主に抗体を分泌する。"},"Q-IMMUNE-L2-03":{"choices":["抗原の情報をT細胞に提示する","抗体を大量に分泌する","酸素を運ぶ"],"hint":"T細胞が抗原を認識するための情報を提示する。","explanation":"樹状細胞は抗原提示を行いT細胞の活性化を助ける。抗体を大量に分泌するのは形質細胞。"},"Q-IMMUNE-L2-04":{"choices":["B細胞の活性化を助ける","抗体を直接大量に分泌する","感染細胞を主に直接破壊する"],"hint":"他の免疫細胞が働くように調節するT細胞を考えよう。","explanation":"ヘルパーT細胞はB細胞などを調節する。抗体分泌は形質細胞、感染細胞の排除は細胞傷害性T細胞などが関わる。"},"Q-IMMUNE-L2-05":{"choices":["B細胞","T細胞","好中球"],"hint":"抗体の種類を決める受容体を持つリンパ球を考えよう。","explanation":"活性化したB細胞の一部は抗体を分泌する形質細胞に分化する。"},"Q-IMMUNE-L2-06":{"choices":["記憶B細胞など","好中球だけ","赤血球だけ"],"hint":"以前出会った抗原に再び応答するリンパ球が残る。","explanation":"記憶B細胞や記憶T細胞が再応答を担う。免疫記憶は抗体だけに限られない。"},"Q-IMMUNE-L3-01":{"choices":["感染部位への遊走と貪食","抗体の大量分泌","抗原提示による未経験T細胞の活性化が主な役割"],"hint":"感染の初期に血管から組織へ移動し、微生物を取り込む。","explanation":"好中球は遊走・貪食などにより微生物への防御に関わる。抗体の分泌は形質細胞の役割。"},"Q-IMMUNE-L3-02":{"choices":["炎症シグナルや抗原提示","抗体を大量に分泌すること","赤血球として酸素を運ぶこと"],"hint":"取り込んだ異物の情報を伝えることもできる。","explanation":"マクロファージは貪食に加え、炎症に関わるシグナルの産生や抗原提示を行う。"},"Q-IMMUNE-L3-03":{"choices":["抗原提示と共刺激","抗原を認識せず抗体を分泌するだけ","赤血球をT細胞に変える"],"hint":"抗原の情報を示すだけでなく、活性化に必要な追加の信号も関わる。","explanation":"樹状細胞は抗原提示と共刺激などによってT細胞の活性化を助ける。"},"Q-IMMUNE-L3-05":{"choices":["二つの腕の先端","Y字の柄の部分","腕と柄のつなぎ目だけ"],"hint":"Y字の2本の腕の先にある可変部を考えよう。","explanation":"抗体の抗原結合部位は代表的なY字形の腕の先端にある。柄は他の免疫分子などとの相互作用に関わる。"},"Q-SENSE-L1-01":{"choices":["網膜","角膜","水晶体"],"hint":"目の 奥に あり、光を 信号に 変える さいぼうが ある。","explanation":"網膜には光を受け取る視細胞がある。角膜と水晶体は光を曲げるよ。"},"Q-SENSE-L1-02":{"choices":["鼓膜","耳小骨","蝸牛"],"hint":"音が 耳の 奥に つたわる はじめの方に ある 薄い膜。","explanation":"音で鼓膜が振動し、耳小骨を通って内耳に振動が伝わる。"},"Q-SENSE-L1-04":{"choices":["味蕾","舌の筋肉","歯"],"hint":"舌などにあり、味のもとになる物質を受け取るよ。","explanation":"味蕾の味覚受容細胞が物質を受け取り、神経へ情報を伝えるよ。"},"Q-SENSE-L1-05":{"choices":["皮膚の感覚のしくみ","運動神経だけ","筋肉だけ"],"hint":"皮膚には触れたことを受け取る受容器がある。","explanation":"皮膚の感覚受容器や神経終末が刺激を受け取り、感覚神経が知らせる。"},"Q-SENSE-L1-06":{"choices":["血液","肺だけ","心臓だけ"],"hint":"酸素は肺で取り込まれ、血管の中を通って筋肉へ届く。","explanation":"血液が酸素を運ぶ。肺は酸素を取り込み、心臓は血液を送り出すよ。"},"Q-SENSE-L2-01":{"choices":["網膜から視神経","視神経から網膜へ","水晶体から直接脳へ"],"hint":"目の奥で光を受け取った後、神経で情報を送る。","explanation":"網膜の視細胞などが光の情報を受け取り、網膜の神経回路を経て視神経から脳へ伝える。"},"Q-SENSE-L2-02":{"choices":["蝸牛の有毛細胞","鼓膜","耳小骨"],"hint":"内耳で振動を電気的な信号に変える細胞を考えよう。","explanation":"鼓膜と耳小骨は振動を伝え、蝸牛の有毛細胞が振動を神経信号へ変換する。"},"Q-SENSE-L2-04":{"choices":["味覚と嗅覚など","味覚だけで決まる","嗅覚だけで決まる"],"hint":"鼻をつまんで食べたときの風味を想像しよう。","explanation":"味覚は味の物質を感じ、嗅覚も風味を形づくる。温度や食感なども関わる。"},"Q-SENSE-L2-06":{"choices":["換気と活動筋への血流が増える","換気は増えるが活動筋への血流は減る","換気と活動筋への血流は変わらない"],"hint":"運動中は筋肉の酸素需要と二酸化炭素産生が増える。","explanation":"持続運動中は通常、換気と活動筋への血流が増え、酸素供給と二酸化炭素の排出を支える。"},"Q-SENSE-L3-01":{"choices":["桿体と錐体","神経節細胞と双極細胞","角膜上皮細胞と水晶体細胞"],"hint":"光を直接受け取る視細胞の2種類。","explanation":"桿体と錐体は光を受容する。網膜の他の神経細胞は情報処理や伝達に関わる。","stem":"ものの形や色などの視覚に関わる代表的な視細胞は？"},"Q-SENSE-L3-02":{"choices":["半規管","蝸牛","耳石器だけ"],"hint":"内耳には回転と直線加速度を検出する別の構造がある。","explanation":"半規管は頭の回転による角加速度を検出する。耳石器は直線加速度や重力に関わり、蝸牛は聴覚に関わる。"},"Q-REG-L1-01":{"choices":["脳下垂体","甲状腺","副腎"],"hint":"脳の下にある 小さな器官で 成長ホルモンを 出すよ。","explanation":"脳下垂体は成長ホルモンなどを分泌し、成長や他の器官の働きに関わるよ。","stem":"成長ホルモンを 出す きかんは？"},"Q-REG-L1-02":{"choices":["甲状腺","脳下垂体","副腎"],"hint":"首の前側で気管の近くにある。","explanation":"甲状腺は首の前にあり、体がエネルギーを使うしくみや成長に関わるホルモンを出すよ。"},"Q-REG-L1-03":{"choices":["副腎","甲状腺","脳下垂体"],"hint":"左右の腎臓の上にある小さな器官。","explanation":"副腎は腎臓の上にある別の器官。体の調節に関わるホルモンを出すよ。"},"Q-REG-L1-04":{"choices":["インスリン","グルカゴン","アドレナリン"],"hint":"食事のあと、血液の中の糖が増えたときに働くホルモン。","explanation":"インスリンは血糖を下げる方向に働き、グルカゴンは上げる方向に働くよ。"},"Q-REG-L1-05":{"choices":["ミトコンドリア","細胞核","細胞膜"],"hint":"細胞の中にある小さな構造で、内側にひだがある。","explanation":"ミトコンドリアは多くの細胞で栄養素からATPをつくる働きに関わるよ。"},"Q-REG-L1-06":{"choices":["細胞核","細胞膜","細胞質だけ"],"hint":"多くの細胞の中にある、DNAをしまっている場所。","explanation":"多くの細胞では核にDNAがある。核がない成熟赤血球のような例外もあるよ。","stem":"多くの さいぼうで、DNAを しまっている 場所は？"},"Q-REG-L1-07":{"choices":["細胞膜","細胞核","ミトコンドリア"],"hint":"細胞全体を取り囲む薄い境目。","explanation":"細胞膜が細胞の内外を区切り、物質の出入りを調節するよ。"},"Q-REG-L1-08":{"choices":["汗","だ液","涙"],"hint":"皮膚から出て、蒸発すると熱をうばうよ。","explanation":"汗が蒸発すると熱が逃げ、体温を下げる方向に働くよ。","stem":"体が あつくなったとき、皮膚から 出て 熱を にがす ものは？"},"Q-REG-L1-09":{"choices":["2つ","1つ","4つ"],"hint":"ひとつの細胞が二つに分かれる代表的な仕組み。","explanation":"普通の体細胞分裂では、一つの細胞から二つの娘細胞ができるよ。","stem":"ふつうの 体細胞分裂で、ひとつの さいぼうは いくつに なる？"},"Q-REG-L2-02":{"choices":["代謝や成長","血糖の調節だけ","体内の水分量の調節だけ"],"hint":"細胞がエネルギーを使う速さや成長に関わる。","explanation":"甲状腺ホルモンは代謝や成長・発達に関わる。血糖調節にはインスリンなども関わる。"},"Q-REG-L2-03":{"choices":["別の器官","同じ器官の別名","腎臓の尿をためる部分"],"hint":"隣り合っていても働きが違う器官だよ。","explanation":"副腎は腎臓の上にある別の内分泌器官。腎臓は尿をつくるなどの働きを持つ。"},"Q-REG-L2-04":{"choices":["グルカゴン","インスリン","甲状腺刺激ホルモン"],"hint":"血糖が低いとき肝臓からグルコースの供給を促す。","explanation":"グルカゴンはすい臓のα細胞から分泌され、肝臓からのグルコース供給を促す。"},"Q-REG-L2-05":{"choices":["ミトコンドリア","細胞核","ゴルジ体"],"hint":"内膜にクリステと呼ばれるひだがある。","explanation":"ミトコンドリアは酸素を利用したATP産生に重要。核はDNAを保管し、ゴルジ体はタンパク質などの加工・仕分けに関わる。"},"Q-REG-L2-06":{"choices":["細胞核","細胞膜","ゴルジ体"],"hint":"DNAを含む、核膜で囲まれた場所。","explanation":"多くのヒトの細胞ではDNAの大部分は核にあり、ミトコンドリアにもDNAがある。成熟赤血球には核がない。"},"Q-REG-L2-07":{"choices":["細胞膜","細胞核","核膜"],"hint":"細胞全体を包む境界に注目しよう。","explanation":"細胞膜は細胞の内外を区切り、物質の選択的な出入りを調節する。核膜は核を囲む。"},"Q-REG-L2-08":{"choices":["ふるえや皮膚血管の収縮","発汗や皮膚血管の拡張","ふるえを止め、熱産生を減らす"],"hint":"熱をつくるか逃がさない方向の反応を考えよう。","explanation":"ふるえは熱を生み、皮膚血管の収縮は熱を逃がしにくくする。"},"Q-REG-L2-09":{"choices":["DNAの複製","染色体の分離","細胞質分裂"],"hint":"二つの娘細胞に情報を渡す準備を考えよう。","explanation":"一般的な体細胞分裂に先立ち、間期のS期にDNAが複製される。","stem":"一般的な体細胞分裂に備えて間期に起こることは？"},"Q-REG-L3-02":{"choices":["基礎代謝など","血糖調節だけ","カルシウム濃度の調節だけ"],"hint":"細胞がエネルギーを使う速さに関係する。","explanation":"T3・T4は基礎代謝や成長・発達などに関わる。甲状腺刺激ホルモンなどにより分泌が調節される。"},"Q-REG-L3-04":{"choices":["β細胞","α細胞","すい臓の腺房細胞"],"hint":"すい島のうち血糖を下げる方向のホルモンを分泌する細胞。","explanation":"β細胞がインスリンを分泌する。α細胞はグルカゴン、腺房細胞は消化酵素を分泌する。"},"Q-REG-L3-05":{"choices":["クリステ","マトリックス","膜間腔"],"hint":"ミトコンドリア内膜が内側に折れ込んだ部分。","explanation":"クリステは内膜のひだで、ATP産生に関わる反応の場となる膜の面積を広げる。"},"Q-REG-L3-06":{"choices":["存在しない","核を1つ持つ","核を2つ持つ"],"hint":"赤血球は成熟する過程で核が取り除かれる。","explanation":"成熟したヒトの赤血球には核がない。成熟過程で核を失い、酸素を運ぶヘモグロビンを多く含む。"},"Q-REG-L3-07":{"choices":["リン脂質二重層など","タンパク質だけの一重層","リン脂質の一重層だけ"],"hint":"水になじむ頭部と水になじみにくい尾部を持つ脂質が並ぶ。","explanation":"細胞膜はリン脂質二重層と膜タンパク質などからなる。物質の選択的な出入りや情報伝達に関わる。"},"Q-REG-L3-08":{"choices":["負のフィードバック","正のフィードバック","変化を検出するだけで応答しない"],"hint":"体温が上がったときに下げる方向へ働く例を考えよう。","explanation":"負のフィードバックは変化を打ち消す方向に働く。正のフィードバックは変化を増幅する方向に働く。"},"Q-REG-L3-09":{"choices":["娘細胞へ分配される","片方の娘細胞だけに分配される","染色体は分配されず元の核に残る"],"hint":"複製された染色体を両側へ分ける。","explanation":"通常の有糸分裂では複製された染色体が分離し、二つの娘細胞へ分配される。"},"Q-LIFE-L1-02":{"choices":["胎盤とへその緒","胎児の肺だけ","胎児の胃だけ"],"hint":"母体と胎児の間に、物質をやり取りする場所がある。","explanation":"胎盤で酸素や養分が胎児側へ移り、へその緒の血管で胎児へ運ばれるよ。"},"Q-LIFE-L2-01":{"choices":["着床","受精","排卵"],"hint":"受精後、分裂を経て子宮の内側に定着すること。","explanation":"胚盤胞が子宮内膜に定着することが着床。受精は卵と精子の融合、排卵は卵巣から卵子が放出されること。"},"Q-LIFE-L2-02":{"choices":["物質交換","母体と胎児の血液を直接混ぜる","胎児が空気を直接吸うための器官"],"hint":"母体と胎児の血液は通常別々に流れ、間で物質が移る。","explanation":"胎盤では母体と胎児の間で酸素・栄養素・二酸化炭素などが交換される。血液は通常直接混ざらない。","stem":"胎盤の主な働きとして適切なのは？"},"Q-LIFE-L2-04":{"choices":["ガス交換","胎盤での物質交換を続ける","肺で血液をつくる"],"hint":"生まれた後は自分で空気を吸い、酸素を取り入れる。","explanation":"出生後は肺で酸素と二酸化炭素を交換する。胎内でのガス交換は胎盤が担う。"},"Q-LIFE-L3-01":{"choices":["卵と精子の双方から","卵だけから","精子だけから"],"hint":"受精では二つの生殖細胞が融合する。","explanation":"通常、受精によって卵と精子の双方から核の遺伝情報を受け継ぐ。","stem":"通常の受精で、核の遺伝情報をどこから受け継ぐ？"},"Q-L1-04":{"hint":"飲み込んだ食べ物は、口から管を通って胃へ行くよ。","explanation":"口でかみ、食道を通って胃へ進む。その後、小腸に送られるよ。"},"Q-L3-24":{"hint":"横から見た線の長さを比べるモデルだよ。実際の吸収量は測っていないよ。","explanation":"同じ横幅でも凹凸のある線は長くなる。立体の柔毛は吸収面積を広げるが、この模型で実際の吸収量や時間は測れない。"}};
const revisedQuestions=questions.map(q=>Object.hasOwn(quizRevisions,q.id)?{...q,...quizRevisions[q.id]}:q);
const data={sources,systems,organs,journeys,goals,labs,questions:revisedQuestions,legacyQuestions:questions,quizBankVersion:2,crossMissions,learningBands,worksheets,version:1};if(typeof module!=='undefined')module.exports=data;root.KD=data;
})(typeof window!=='undefined'?window:globalThis);
