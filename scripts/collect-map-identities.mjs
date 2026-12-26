import fs from 'node:fs/promises';import {createHash} from 'node:crypto';
import {normalizeMapText as norm,splitMapName,canonicalRegion,genericRegion,buildMapCatalog} from './map-catalog.mjs';
const k=JSON.parse(await fs.readFile('.cache/map-catalog-reference.json','utf8')).rows;
const geo=JSON.parse(await fs.readFile('.cache/map-regions-reference.json','utf8')).rows;
const gms=JSON.parse(await fs.readFile('.cache/gms83-maps.json','utf8'));
const tms=JSON.parse(await fs.readFile('.cache/tms209-maps.json','utf8'));
const raw=JSON.parse(await fs.readFile('.cache/a2983456456.github.io-_artale-drop_map.json','utf8'));
const monsters=JSON.parse(await fs.readFile('data/monsters.json','utf8'));
const allNames=[...new Set(Object.values(raw).flatMap(v=>Object.keys(v)).filter(n=>n!=='野王BOSS'))];
const index=rows=>{const map=new Map();for(const r of rows)if(r.name){const key=norm(r.name),a=map.get(key)||[];a.push(r);map.set(key,a);}return map;};
const ki=index(k),gi=index(geo),ti=index(tms),ei=index(gms);
function matchesFor(rawName){
 const {prefix,shortName}=splitMapName(rawName),key=norm(shortName);let kr=ki.get(key)||[],gr=gi.get(key)||[];const tr=ti.get(key)||[];
 if(!gr.length&&kr.length){gr=geo.filter(r=>kr.some(x=>{const slug=decodeURIComponent(new URL(r.source).pathname.split('/').filter(Boolean).at(-1));return norm(slug).endsWith(norm(x.english));}));}
 const region=canonicalRegion(prefix);
 if(!genericRegion(prefix)){const a=kr.filter(r=>canonicalRegion(r.region)===region);if(a.length)kr=a;const b=gr.filter(r=>canonicalRegion(r.region)===region);if(b.length)gr=b;}
 const er=kr.flatMap(r=>ei.get(norm(r.english))||[]),ids=new Set(er.map(r=>r.id)),cross=tr.filter(r=>ids.has(r.id));
 const candidates=cross.length?cross:er.length&&tr.length?[...er,...tr]:er.length?er:tr;
 return {prefix,shortName,kr,gr,tr,candidates:[...new Map(candidates.map(r=>[r.id,r])).values()]};
}
const prefixes=new Map();for(const rawName of allNames){const m=matchesFor(rawName);if(m.candidates.length!==1)continue;const regions=[...new Set(m.kr.map(r=>canonicalRegion(r.region)).filter(r=>!genericRegion(r)))];if(regions.length!==1)continue;const id=String(m.candidates[0].id).padStart(9,'0');for(const length of [3,2]){const prefix=id.slice(0,length),set=prefixes.get(prefix)||new Set();set.add(regions[0]);prefixes.set(prefix,set);}}
function contextRegion(name){
 if(/雅典娜|女神之塔/.test(name))return '女神之塔組隊任務';
 if(/遺棄之塔|塔之黑暗|塔之迷宮|時空的裂縫/.test(name))return '玩具城組隊任務';
 if(/海盜王|海賊|深山人蔘|船首|前往海盜船/.test(name))return '海盜王組隊任務';
 if(/四週年|蛋糕地圖|舞獅|皮卡啾派對|西瓜田|起司倉庫|恰吉|雪吉拉的出沒|코-크|啤酒帳棚/.test(name))return '期間活動';
 if(/2轉|試煉|考驗|練武場|訓練場|瑪哈|達克魯|卡伊琳|戴利|泰勒斯|異界弓箭手/.test(name))return '職業試煉';
 if(/中央研究室|被封鎖的研究室|猶利塔|瑪迦提亞/.test(name))return '納希沙漠';
 if(/忍耐之林|沉睡森林/.test(name))return '維多利亞';
 if(/武陵/.test(name))return '桃花仙境';if(/靈藥幻境/.test(name))return '靈藥幻境';if(/鯨魚號/.test(name))return '維多利亞';
 if(/奈特的金字塔|納希/.test(name))return '納希沙漠';
 return null;
}
const identities={};
for(const rawName of allNames){const m=matchesFor(rawName),candidate=m.candidates.length===1?m.candidates[0]:null,gameId=candidate?String(candidate.id).padStart(9,'0'):null;
 const krRegions=[...new Set(m.kr.map(r=>canonicalRegion(r.region)).filter(r=>!genericRegion(r)))],geoRegions=[...new Set(m.gr.map(r=>canonicalRegion(r.region)))];
 let region=!genericRegion(m.prefix)&&m.prefix?canonicalRegion(m.prefix):geoRegions.length===1?geoRegions[0]:krRegions.length===1?krRegions[0]:null;
 let regionBasis=region?'reference-name':'unresolved';
 if(!region&&gameId){for(const length of [3,2]){const options=prefixes.get(gameId.slice(0,length));if(options?.size===1){region=[...options][0];regionBasis='reference-id-group';break;}}}
 if(!region){region=contextRegion(m.shortName);if(region)regionBasis='named-context';}
 if(!region&&candidate?.streetName&&!genericRegion(candidate.streetName)){region=canonicalRegion(candidate.streetName);regionBasis='version-reference-street';}
 if(!region)region='區域待核對';
 const id=gameId?'map-'+gameId:'source-'+createHash('sha256').update(region+'|'+norm(m.shortName)+'|'+m.prefix.trim()).digest('hex').slice(0,16);
 identities[rawName]={id,...(gameId?{gameId}:{}),shortName:m.shortName,region,hidden:genericRegion(m.prefix)||m.gr.some(r=>r.hidden),identityStatus:gameId?'version-reference':m.candidates.length>1?'ambiguous':'source-name',regionBasis,sources:[...new Set([...m.kr.map(r=>r.source),...m.gr.map(r=>r.source),...(candidate?[`https://maplestory.io/api/${gms.some(r=>r.id===candidate.id)?'GMS/83':'TMS/209'}/map/${candidate.id}/name`]:[])])],...(m.candidates.length>1?{candidates:m.candidates.map(r=>({gameId:String(r.id).padStart(9,'0'),name:r.name,streetName:r.streetName}))}:{})};
}
const sameIds=new Map();for(const [raw,record] of Object.entries(identities)){if(!record.gameId)continue;const rows=sameIds.get(record.gameId)||[];rows.push([raw,record]);sameIds.set(record.gameId,rows);}
for(const rows of sameIds.values()){const names=new Set(rows.map(([,r])=>norm(r.shortName))),regions=new Set(rows.map(([,r])=>r.region));if(names.size>1||regions.size>1){for(const [raw,r] of rows){r.candidates=[{gameId:r.gameId,name:r.shortName}];delete r.gameId;r.identityStatus='ambiguous';r.id='source-'+createHash('sha256').update(raw).digest('hex').slice(0,16);}}}
await fs.writeFile('data/map-identities.json',JSON.stringify({schema:1,generatedAt:new Date().toISOString(),note:'地圖識別與圖片參考不覆寫 Artale 怪物數值；非唯一對應保留待核對，不按同名強行合併。',records:identities}));
const result=buildMapCatalog(monsters,raw,identities);await fs.writeFile('data/maps.json',JSON.stringify(result.maps));await fs.writeFile('data/monsters.json',JSON.stringify(result.monsters));
const manifest=JSON.parse(await fs.readFile('data/manifest.json','utf8'));manifest.stats.maps=result.maps.length;manifest.stats.mapsWithGameId=result.maps.filter(m=>m.gameId).length;await fs.writeFile('data/manifest.json',JSON.stringify(manifest));
console.log(JSON.stringify({sourceNames:allNames.length,maps:result.maps.length,merged:allNames.length-result.maps.length,withGameId:result.maps.filter(m=>m.gameId).length,unresolvedRegions:result.maps.filter(m=>m.region==='區域待核對').map(m=>m.name),ambiguous:result.maps.filter(m=>m.identityStatus==='ambiguous').map(m=>m.name),sample:result.maps.filter(m=>/青蛇濕地|圖書館|烏魯莊園 II|菇菇公園/.test(m.name)).map(m=>({id:m.id,name:m.name,gameId:m.gameId}))},null,2));
