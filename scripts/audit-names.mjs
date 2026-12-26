import {readFile,writeFile} from 'node:fs/promises';
import {nameQuality,nameQualityLabel} from '../name-quality.mjs';
const load=async name=>JSON.parse(await readFile('data/'+name+'.json','utf8'));
const rows=[];
for(const category of ['monsters','maps','items','legacy'])for(const row of await load(category))rows.push({category,id:row.id||row.name,name:row.name,source:row.source||'https://a2983456456.github.io/artale-drop/',...(category==='legacy'?{source:row.source}:{}),...(category==='monsters'?{maps:row.maps.length,drops:row.drops.length}:{})});
for(const job of await load('skills'))for(const row of job.skills)rows.push({category:'skills',id:job.id+'~'+row.id,name:row.name,source:row.source||job.official});
const counts={},issues=[];for(const row of rows){const status=nameQuality(row.name);counts[status]=(counts[status]||0)+1;if(status!=='reviewed')issues.push({...row,status,label:nameQualityLabel(status)});}
const report={schema:1,checkedAt:new Date().toISOString(),totalNames:rows.length,counts,note:'檢查公開資料的主要顯示名稱。英文或韓文不等於編碼亂碼；CD、GL、PvP、AI、羅馬數字及單字母標記保留。占位或字元異常名稱以 ID 顯示待確認；原始名稱、圖片網址及資料關聯不變。未翻譯項目不自行推定官方中文名。「？？？」與原版雙語索引名稱相符，保留並獨立標記，不能僅憑問號認定轉碼錯誤。',issues};
await writeFile('data/name-audit.json',JSON.stringify(report));console.log(JSON.stringify({totalNames:report.totalNames,counts},null,2));
