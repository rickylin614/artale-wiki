export function normalizeMapText(value){
 const roman={I:'1',II:'2',III:'3',IV:'4',V:'5',VI:'6',VII:'7',VIII:'8',IX:'9',X:'10'};
 return String(value??'').normalize('NFKC').replace(/臺/g,'台').replace(/祕/g,'秘').replace(/([IVX]+)(?=$|[\s<>])/g,x=>roman[x]||x).replace(/[\s<>:：·・,，.。()（）'’\-–]/g,'').toLocaleLowerCase();
}
export const genericRegion=region=>/隱藏|隱密|隐藏|hidden|히든/i.test(region||'');
export function splitMapName(name){const [prefix,...parts]=String(name).normalize('NFKC').split(/[:：]/);return {prefix:parts.length?prefix.trim():'',shortName:(parts.length?parts.join('：'):prefix).replace(/\s+/g,' ').trim()};}
export function canonicalRegion(region){return ({'維多利亞島':'維多利亞','米納爾森林':'神木村','武陵桃園':'桃花仙境','路德斯湖':'玩具城','日本 古代神社':'日本','日本 昭和村':'昭和村','新加坡 幽靈船':'新加坡','新葉城 邊陲地帶':'新葉城','江戶村':'日本','時間之路':'時間神殿','神殿深處':'時間神殿','皇后之路':'耶雷弗'})[region]||region;}
export function resolveMap(maps,key){
 const byId=maps.find(m=>m.id===key);if(byId)return {kind:'found',row:byId};
 const clean=value=>String(value??'').normalize('NFKC').trim(),query=clean(key);
 const rows=maps.filter(m=>[m.name,m.displayName,...(m.aliases||[])].some(n=>clean(n)===query));
 return rows.length===1?{kind:'found',row:rows[0]}:rows.length?{kind:'ambiguous',rows}:{kind:'missing'};
}
export function buildMapCatalog(monsters,sourceMaps,identities){
 const records=new Map(),links=new Map();
 for(const monster of monsters){const ids=[];for(const rawName of Object.keys(sourceMaps[monster.name]||{}).filter(n=>n!=='野王BOSS')){
   const split=splitMapName(rawName),identity=identities[rawName]||{id:'source:'+rawName.normalize('NFKC').trim(),region:genericRegion(split.prefix)?'區域待核對':canonicalRegion(split.prefix),shortName:split.shortName,identityStatus:'unresolved',sources:[]};
   if(!records.has(identity.id))records.set(identity.id,{...identity,name:identity.region+'：'+identity.shortName,monsters:[],aliases:[],sourceNames:[]});
   const row=records.get(identity.id);row.monsters.push(monster.id);row.aliases.push(rawName);row.sourceNames.push(rawName);ids.push(row.id);
 }links.set(monster.id,[...new Set(ids)]);}
 const maps=[...records.values()];for(const m of maps){m.monsters=[...new Set(m.monsters)];m.aliases=[...new Set([...m.aliases,m.name])];m.sourceNames=[...new Set(m.sourceNames)];}
 const names=new Map();for(const m of maps){const group=names.get(m.name)||[];group.push(m);names.set(m.name,group);}
 for(const m of maps){m.displayName=names.get(m.name).length>1?m.name+' · '+(m.gameId||m.id):m.name;}
 const byId=new Map(maps.map(m=>[m.id,m]));
 return {maps,monsters:monsters.map(m=>{const ids=links.get(m.id)||[];return {...m,mapIds:ids,maps:ids.map(id=>byId.get(id).displayName)};})};
}
