import {writeFile,readFile}from'node:fs/promises';
const source=(id)=>`https://forum.gamer.com.tw/C.php?bsn=79354&snA=${id}`;
// Original concise recommendations. Facts are cited; budget assumptions are explicitly editorial.
const guides=[
 {id:'island',name:'先完成楓之島，再選擇武器',min:1,max:10,budget:['beginner','funded'],jobs:['全部'],map:'楓之島',mode:'任務',cost:'低',summary:'先熟悉移動、補品與轉職需求。新手以成長箱裝備起步，資金先留給後續武器與藥水。',conditions:['養成攻略的前期路線；各職業轉職條件仍須分別確認。'],source:source(12052),updated:'2026-12-14',evidence:'攻略摘要'},
 {id:'early',name:'黑肥肥 → 火肥肥／沙漠',min:20,max:35,budget:['beginner'],jobs:['全部'],map:'黑肥肥領土／東方岩石山6／薩赫勒地區',mode:'單練',cost:'低',summary:'先選能穩定擊殺、補品負擔低的怪。換圖後若命中或清怪速度明顯下降，繼續待在上一區。',conditions:['不同職業的轉圖時間不同；這是路線選項，並非全職業的最快解。'],source:source(12052),updated:'2026-12-14',evidence:'攻略摘要'},
 {id:'cleric',name:'治癒系：天使猴 → 邪術娃娃',min:40,max:60,budget:['beginner'],jobs:['主教'],map:'猴子沼澤地3／新葉城更衣室',mode:'單練',cost:'低',summary:'僧侶可選可被治癒攻擊的怪物。依群體治癒、魔力吸收成形程度，衡量清怪與續航。',conditions:['屬於祭司祝福機養成路線；若要當長期本尊，請另外考量血魔成長技能的順序。'],source:source(12052),updated:'2026-12-14',evidence:'攻略摘要'},
 {id:'cd',name:'音響與 CD：把主力技能練起來',min:60,max:90,budget:['beginner','funded'],jobs:['全部'],map:'名人大道東部／南部區域',mode:'單練／組隊',cost:'中',summary:'比較音響與 CD 的實際命中、受傷及擊殺時間。省錢路線先補命中與武器，再考慮提早越等。',conditions:['等級區間為多條養成路線的交集，不是入場門檻。','法系與物理系的合適技能不同；不要為短期速度犧牲本尊所需的成長技能。'],source:source(12052),updated:'2026-12-14',evidence:'攻略＋編輯歸納'},
 {id:'fish',name:'魚屋：先確認能否自行拆屋',min:90,max:116,budget:['beginner','funded'],jobs:['全部'],map:'深海峽谷2',mode:'單練',cost:'中',summary:'拆屋能力和屬性抗性會改變收益。先試打完整一輪，確認補品與命中負擔，再決定是否長駐。',conditions:['拳霸養成路線以 90–116 作為參考；其他職業需要另外試打。','屬性增益未必增加輸出；別把小魚與魚屋本體的抗性混為一談。'],source:source(12052),updated:'2026-12-14',evidence:'攻略＋編輯歸納'},
 {id:'funded-fish',name:'有預算：僱人拆魚屋',min:50,max:100,budget:['funded'],jobs:['全部'],map:'深海峽谷2',mode:'付費服務',cost:'高',summary:'這是有裝備與服務預算的選項。先用短時段測出「實拿經驗／分鐘」與「拆屋費＋藥水」，再和自行練 CD 比較。',conditions:['50 等提早魚屋只見於特定高裝備玩法，並非一般新手可直接照做。','服務是否適用你的職業、組隊等差與當日規則，需現場確認。','炎盔／項鍊先檢查穿戴需求；無法穿戴時不列為即時增益。'],source:source(12426),updated:'2026-12-17',evidence:'攻略提及＋編輯預算情境'},
 {id:'striker',name:'平民閃雷：別把「平民」當裸裝',min:60,max:120,budget:['beginner','funded'],jobs:['閃雷悍將'],map:'CD → 魚屋 → 翼龍／中央路2',mode:'單練',cost:'中',summary:'原攻略仍預設有炎盔；沒有時應延後換圖。會心對三轉體驗有影響，但養成成本也要一起算。',conditions:['原作者提醒：無炎盔可晚約 5–10 等轉圖，仍以實戰命中為準。','四轉前後主攻技能不同，不用三轉的會心收益代表整個職業。','中央路2 是原文特定裝備下的提早練法；一般新手不要只看推薦等級。'],source:source(12426),updated:'2026-12-17',evidence:'攻略摘要'},
 {id:'late',name:'四轉過渡：蝴蝶／骨龍／藍翼龍',min:116,max:135,budget:['beginner','funded'],jobs:['全部'],map:'苔癬森林小徑／死龍巢穴／藍翼龍巢穴',mode:'單練／團練',cost:'中至高',summary:'依職業挑選主練圖，搭配實際成形的技能比較。團練要連同分工、祈禱、找隊時間一起計算。',conditions:['養成攻略中拳霸、弓系、聖騎的選擇不同，沒有通用的最佳圖。'],source:source(12052),updated:'2026-12-14',evidence:'攻略＋編輯歸納'},
 {id:'singapore',name:'新加坡：先試中央路2、幽靈船',min:120,max:145,budget:['beginner','funded'],jobs:['全部'],map:'中央路2／幽靈船2、5、6',mode:'單練',cost:'中至高',summary:'可作為四轉後的候選區域。先測受傷、命中與一輪重生的清怪能力，再選擇留在中央路或進幽靈船。',conditions:['新加坡怪物有 Artale 專屬等級，不能照原版楓之谷的等級表。','地圖選項參考 9 月區域攻略，轉圖時機以 12 月職業攻略補充。'],source:source(11742),extraSources:[source(12426),source(12052)],updated:'2026-12-17',evidence:'跨攻略整理'},
 {id:'ulu',name:'烏魯莊園 II：高裝備後再比較',min:130,max:200,budget:['funded'],jobs:['全部'],map:'烏魯莊園 II／烏魯城周邊／烏魯城中心',mode:'單練',cost:'高',summary:'進階機體可把烏魯列入實測。清怪拍數、補品費與找到空圖的時間，比單次最高傷害更有參考價值。',conditions:['閃雷攻略的提早進入不代表全職業都適用。','劍士區域攻略 9/29 已更正：史萊奇可被磁鐵吸引，舊結論不要沿用。'],source:source(12426),extraSources:[source(11724)],updated:'2026-12-17',evidence:'攻略＋版本修正'}
];
const buffs=[
 {name:'速度激發',job:'盜賊',level:37,skillLevel:20,role:'移動與前期養成',note:'可先解鎖速度祝福，再依職業路線考慮其他增益。'},
 {name:'幸運術',job:'暗殺者',level:77,skillLevel:20,role:'農幣與長期補給',note:'與祈禱的先後取捨取決於你缺楓幣還是時間。'},
 {name:'神聖祈禱',job:'祭司',level:81,skillLevel:30,role:'經驗增益',note:'這是純增益養成門檻；若同時保留聖光，所需等級與洗點安排不同。'},
 {name:'神聖之火',job:'槍騎兵',level:41,skillLevel:30,role:'生存門檻',note:'先確認加成後是否足以承受目標怪傷害。'},
 {name:'激勵',job:'狂戰士',level:37,skillLevel:20,role:'基礎輸出',note:'採技改後技能與職業對應。'},
 {name:'自然力重置',job:'烈焰巫師',level:38,skillLevel:20,role:'魔法轉無屬',note:'僅影響魔法；會同時失去剋屬加成及部分異常狀態效果。'},
 {name:'會心之眼',job:'箭神',level:129,skillLevel:30,role:'暴擊增益',note:'優先投點的純增益路線為 129；若先點其他四轉技能則延後。租用前實測能否少打一拍。'},
 {name:'最終極速',job:'拳霸',level:126,skillLevel:20,role:'攻速增益',note:'高等養成成本需和本尊武器、技能書投資一起比較。'}
];
await writeFile('data/guides.json',JSON.stringify({reviewedAt:'2026-12-25',baseline:'2026-11-24 皇家與冒險家技改',guides,buffs:buffs.map(b=>({...b,source:source(12052),updated:'2026-12-14'})),policy:{maxAgeDays:180,cutoff:'2026-06-28',types:['攻略','問題'],note:'只收 Artale；排除其他伺服器、閒聊、抱怨、作者已註明過時的版本。日期新不代表所有結論都適用，問題帖只作觀點參考。'},excludedExamples:[{title:'70–120 舊版推薦',reason:'原作者明確聲明已不適用',url:'https://forum.gamer.com.tw/G2.php?bsn=79354&sn=89'},{title:'ChronoStory 開荒 0–150',reason:'不同伺服器，不匯入 Artale 推薦',url:source(10703)}]}));
const articles=JSON.parse(await readFile('data/articles.json','utf8'));for(const a of articles){if(['12052','12426'].includes(a.id))a.review='已整理養成與練功條件';if(a.updated<'2026-11-24')a.review='早於11/24技改：僅供原文參考';}await writeFile('data/articles.json',JSON.stringify(articles));
