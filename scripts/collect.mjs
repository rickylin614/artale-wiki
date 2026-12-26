import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as cheerio from 'cheerio';
import {readDataConstant,readNestedDataValue} from './source-data.mjs';
import {extractOfficialPanels} from './official-skill-panels.mjs';
import {levelCoverage} from '../skill-levels.mjs';
import {buildMapCatalog} from './map-catalog.mjs';
const offline=process.argv.includes('--offline');
const stamp=new Date().toISOString();
await mkdir('.cache',{recursive:true});await mkdir('data',{recursive:true});
const receipts=[];
async function fetchText(url){
 const file='.cache/'+new URL(url).hostname+'-'+new URL(url).pathname.replaceAll('/','_');
 let text,retrievedAt=stamp;
 if(offline){text=await readFile(file,'utf8');retrievedAt=(await stat(file)).mtime.toISOString();}
 else {const r=await fetch(url,{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error(`${r.status}: ${url}`);text=await r.text();await writeFile(file,text);}
 receipts.push({url,sha256:createHash('sha256').update(text).digest('hex'),bytes:Buffer.byteLength(text),retrievedAt});return text;
}
const save=async(n,v)=>writeFile('data/'+n+'.json',JSON.stringify(v));
function declaration(src,name){return readDataConstant(src,name);}
const dropRoot='https://a2983456456.github.io/artale-drop/';
const raw={};for(const n of ['mob','drop_data','map','area','alias','item'])raw[n]=JSON.parse(await fetchText(dropRoot+n+'.json'));
function resistance(code){
 const labels={I:'冰',F:'火',L:'雷',S:'毒',H:'聖',P:'物理'};const states={'1':'免疫','2':'抗性','3':'弱點'};const out=[];
 if(code==='ALL2')return [{element:'全屬性',state:'抗性'}];
 for(let i=0;i<code.length;){if(code.slice(i,i+2)==='HS'){out.push({element:'治癒',state:'可傷害'});i+=2;continue;}const e=labels[code[i]],s=states[code[i+1]];if(e&&s){out.push({element:e,state:s});i+=2;}else{i++;}}
 return out;
}
let monsters=Object.entries(raw.mob).filter(([n])=>n).map(([name,v])=>({
 id:String(v[8]||name).replace('.img.xml',''),name,level:v[0],hp:v[1],mp:v[2],exp:v[3],pdef:v[4],mdef:v[5],eva:v[6],accuracy:v[7],
 resistance:resistance(v[9]||''),resistanceCode:v[9]||null,resistanceStatus:resistance(v[9]||'').length?'source-listed':'unknown',
 maps:Object.keys(raw.map[name]||{}).filter(x=>x!=='野王BOSS'),drops:raw.drop_data[name]||[],dropStatus:raw.drop_data[name]?'source-listed':'unknown',
 source:dropRoot,aliases:[],crossChecks:[]
}));
// Some source records reuse an image ID for different monsters. Preserve each
// source assertion with an independent record key; never silently merge them.
const grouped=new Map();for(const m of monsters){m.sourceId=m.id;(grouped.get(m.sourceId)||grouped.set(m.sourceId,[]).get(m.sourceId)).push(m);}
for(const [id,rows]of grouped)if(rows.length>1)rows.forEach((m,i)=>{m.id=id+'-variant-'+(i+1);m.idConflict=true;});
// Small targeted cross-check only; do not mirror this site's compilation.
for(const slug of ['slimy','mr-anchor','slygie','veetron','petrifighter','montrecer']){
 const url='https://www.artalemaplestory.com/zh/monsters/'+slug;const $=cheerio.load(await fetchText(url));
 const name=$('h1').first().text().trim();const card=$('main');
 const target=monsters.find(m=>m.name===name||({slimy:'幽靈清潔工','mr-anchor':'幽靈船員',slygie:'史萊奇',veetron:'維壯',petrifighter:'石化戰士',montrecer:'蒙特雷瑟'})[slug]===m.name);
 if(target){let content=card.text();const nums={};for(const [k,label]of [['hp','HP'],['exp','EXP']]){const r=content.match(new RegExp(label+'[：:]\\s*([\\d,]+)'));if(r)nums[k]=Number(r[1].replaceAll(',',''));}target.crossChecks.push({url,fields:nums,note:'僅交叉核對基礎數值；頁面未明示的抗性維持未知。'});}
}
const imageData=JSON.parse(await readFile('data/monster-artwork.json','utf8'));monsters=monsters.map(m=>({...m,image:imageData.records[m.id]||null}));
const identityData=JSON.parse(await readFile('data/map-identities.json','utf8'));const catalog=buildMapCatalog(monsters,raw.map,identityData.records);monsters=catalog.monsters;
const items={};const maps=catalog.maps;for(const m of monsters){for(const n of m.drops)(items[n]??=[]).push(m.id);}
const itemIds=new Map();for(const [id,name]of Object.entries(raw.item))if(!itemIds.has(name))itemIds.set(name,id);
await save('monsters',monsters);await save('items',Object.entries(items).map(([name,monsters])=>{const id=itemIds.get(name)||'';const category=id.startsWith('1')?'equipment':id.startsWith('204')?'scrolls':id.startsWith('229')?'books':id.startsWith('2')?'supplies':'other';return {name,monsters,category};}));await save('maps',maps);
const skillRoot='https://jonesgoober8433-lab.github.io/boa19950303-artale/';
const base=declaration(await fetchText(skillRoot+'official-data.js'),'allProfessionsData');
const adv=declaration(await fetchText(skillRoot+'v1124-adventurer.js'),'V1124_ADV');
const cyg=declaration(await fetchText(skillRoot+'v1124-cygnus.js'),'artaleCygnusSpec');
const slugs={Bishop:'bishop',archmage_fp:'archmage-fp',archmage_il:'archmage-il',Hero:'hero',Paladin:'paladin',DarkKnight:'darkknight',Bowmaster:'bowmaster',Marksman:'marksman',Shadower:'shadower',NightLord:'nightlord',Buccaneer:'buccaneer',Corsair:'corsair'};
// Slugs are discovered from official navigation, not inferred when requested.
const firstURL='https://artale.live/tw/patch-notes/cygnus-knights/hero';
let first=await fetchText(firstURL);let $official=cheerio.load(first);
const officialLinks=new Map();
for(const html of [first,await fetchText('https://artale.live/tw/patch-notes/cygnus-knights/flamewizard')]){const $=cheerio.load(html);$('a[href*="/patch-notes/cygnus-knights/"]').each((i,e)=>officialLinks.set($(e).text().trim(),$(e).attr('href')));}
const jobs=[];
for(const [job,data]of Object.entries(base)){
 const en=job.match(/\(([^)]+)\)/)?.[1];const name=job.split(' (')[0];
 const skills=[];for(const [stage,arr]of Object.entries(data.skills))for(const s of arr){skills.push({id:s.id,name:s.name,tier:data.jobStagesOrder?.indexOf(stage)??null,max:s.maxLevel,pre:s.preRequisite||{},levels:(s.levels||[]).map(l=>l?.effect||null),status:'baseline',source:skillRoot+'index.html',tables:[]});}
 for(const s of adv[job]||[]){let ix=skills.findIndex(x=>x.name===(s.oldName||s.name));if(s.deleted){if(ix>=0)skills.splice(ix,1);continue;}let target=ix>=0?skills[ix]:{id:s.pid,name:s.name,tier:s.tier,max:s.max,pre:{},tables:[]};target.name=s.name;target.gameId=s.pid;target.max=s.max||target.max;target.tier=s.tier||target.tier;target.baseLevels=target.levels||[];target.levels=Array.from({length:target.max+1},(_,lv)=>lv?((s.panels||[]).flatMap(p=>(p.stats||[]).filter(x=>!x.removed).map(st=>{let v=st.after?.[lv-(p.from||1)];return v==null?null:st.label+': '+v+(st.unit||'');})).filter(Boolean).join('；')||target.baseLevels[lv]||null):null);target.status='patch-source';target.source=skillRoot+'index.html';target.rangeOnly=s.rangeOnly||[];if(ix<0)skills.push(target);}
 jobs.push({id:en||name,name,skills});
}
for(const [en,j]of Object.entries(cyg)){jobs.push({id:en,name:j.zh,skills:j.skills.map(s=>({id:s.pid,name:s.name,tier:s.tier,max:s.maxLevel,pre:s.pre?{[s.pre[0]]:s.pre[1]}:{},levels:[null,...Array.from({length:s.maxLevel},(_,i)=>(s.stats||[]).map(([label,values])=>values[i]==null||values[i]==='無'?null:label+': '+values[i]).filter(Boolean).join('；')||null)],status:'patch-source',source:skillRoot+'index.html',tables:[]}))});}
for(const job of jobs){
 let path=officialLinks.get(job.name);if(!path&&job.name==='火毒大魔導')path=officialLinks.get('大魔導士（火、毒）');if(!path&&job.name==='冰雷大魔導')path=officialLinks.get('大魔導士（冰、雷）');
 if(!path){console.log('Missing official nav',job.name);continue;}
 const url=new URL(path,'https://artale.live').href;const html=url===firstURL?first:await fetchText(url);const $=cheerio.load(html);const panels=extractOfficialPanels(html);
 job.official=url;
 $('article[id^="skill-"]').each((i,e)=>{
  const el=$(e),heading=el.find('h4').first().text().trim(),name=heading.split('→').at(-1).trim();if(!name)return;
  const tag=el.find('header').first().text();let skill=job.skills.find(s=>s.gameId===el.attr('id').replace('skill-',''))||job.skills.find(s=>s.name===name);
  if(/刪除/.test(tag)){job.skills=job.skills.filter(s=>s.name!==name);return;}
  if(!skill){skill={id:el.attr('id'),name,levels:[],pre:{},tables:[]};job.skills.push(skill);}
  skill.max=Number(tag.match(/最高等級\s*:\s*(\d+)/)?.[1])||skill.max;
  const stage=el.closest('section').find('h3').first().text();skill.tier=({ '1轉':1,'一轉':1,'二轉':2,'三轉':3,'四轉':4 })[stage.trim()]||skill.tier;
  skill.status='official';skill.source=url;skill.tables=[];
  skill.gameId=el.attr('id').replace('skill-','');skill.officialPanels=panels.get(el.attr('id'))||[];
  el.find('table').each((i,t)=>{const table=$(t);const headers=table.find('thead th').map((i,x)=>$(x).text().trim()).get();const rows=[];table.find('tbody tr').each((i,row)=>rows.push($(row).children('th,td').map((i,x)=>$(x).text().trim()).get()));if(rows.length)skill.tables.push({headers,rows});});
  // Official HTML only renders the selected maximum level. Never interpolate the other levels.
  skill.officialMaxOnly=true;
 });
}
// Shared skills use the simulator's explicit same-name/same-cap rule; conflicting
// candidates remain blank. These are references, not official verification.
const explorerSkills=jobs.slice(0,12).flatMap(j=>j.skills.map(s=>({...s,owner:j.id})));
for(const job of jobs.slice(12))for(const skill of job.skills)if(!skill.levels?.some(Boolean)){
 let candidates=explorerSkills.filter(s=>s.name===skill.name&&s.max===skill.max&&(s.levels?.some(Boolean)||s.baseLevels?.some(Boolean)));
 const signature=s=>JSON.stringify(s.levels?.some(Boolean)?s.levels:s.baseLevels);
 if(new Set(candidates.map(signature)).size>1){const preference=({'WindBreaker|替身術':'Bowmaster','Striker|衝鋒':'Buccaneer'})[job.id+'|'+skill.name];candidates=candidates.filter(s=>s.owner===preference);}
 if(candidates.length){const source=candidates[0];skill.levels=source.levels?.some(Boolean)?source.levels:source.baseLevels;skill.referenceNote='同名共用技能參考；需核對當前遊戲版本。';}
}
const beginnerText=await fetchText(skillRoot+'official-beginner.js');
const beginner=[readNestedDataValue(beginnerText,'addBeginnerSkills','SNAIL'),readNestedDataValue(beginnerText,'addBeginnerSkills','NIMBLE'),readNestedDataValue(beginnerText,'addBeginnerSkills','recovery',['恢復'])];
for(const [id,name]of[['Beginner','初心者'],['Noblesse','貴族']])jobs.push({id,name,skills:beginner.map(s=>({id:s.id,name:s.name,tier:0,max:s.maxLevel,pre:{},levels:s.levels.map(l=>l?.effect||null),status:'baseline',source:skillRoot+'index.html',tables:[]}))});
for(const job of jobs)for(const skill of job.skills){skill.levelCoverage=levelCoverage(skill);delete skill.officialMaxOnly;}
await save('skills',jobs);
await save('skill-coverage',{generatedAt:stamp,referencePage:'https://kafuffu20.com/artale/skills/',note:'參考頁只作操作方式與補充查詢，不批次匯入。官方逐級陣列與既有來源的參考數值分開記載。',jobs:jobs.map(job=>({id:job.id,name:job.name,skills:job.skills.length,totalLevels:job.skills.reduce((n,s)=>n+s.max,0),availableLevels:job.skills.reduce((n,s)=>n+s.levelCoverage.available,0),officialLevels:job.skills.reduce((n,s)=>n+s.levelCoverage.official,0),missing:job.skills.filter(s=>s.levelCoverage.missing.length).map(s=>({id:s.id,name:s.name,levels:s.levelCoverage.missing,source:s.source}))}))});
// Legacy facts stay separate from Artale records and never become leveling recommendations.
const legacy=[];
for(let i=1;i<=18;i++){
 const url='http://www.crazygame.idv.tw/maple/monster'+String(i).padStart(4,'0')+'.html';const $=cheerio.load(await fetchText(url));
 const rows=$('tr').filter((i,e)=>/^\d{2}$/.test($(e).children('td').first().text().trim()));
 for(const e of rows){const v=$(e).children('td').map((i,x)=>$(x).text().trim()).get();if(v.length===12&&/^\d+$/.test(v[2])){legacy.push({name:v[1],level:Number(v[2]),hp:v[3],mp:v[4],exp:v[5],source:url,scope:'legacy-maplestory'});}}
}
await save('legacy',legacy);
const stats={monsters:monsters.length,withDrops:monsters.filter(m=>m.drops.length).length,items:Object.keys(items).length,maps:maps.length,mapsWithGameId:maps.filter(m=>m.gameId).length,monsterImages:monsters.filter(m=>m.image).length,jobs:jobs.length,skills:jobs.reduce((n,j)=>n+j.skills.length,0),officialSkills:jobs.reduce((n,j)=>n+j.skills.filter(s=>s.status==='official').length,0),legacy:legacy.length,unknownResistance:monsters.filter(m=>m.resistanceStatus==='unknown').length};
stats.skillLevels=jobs.reduce((n,j)=>n+j.skills.reduce((m,s)=>m+s.max,0),0);stats.availableSkillLevels=jobs.reduce((n,j)=>n+j.skills.reduce((m,s)=>m+s.levelCoverage.available,0),0);stats.officialSkillLevels=jobs.reduce((n,j)=>n+j.skills.reduce((m,s)=>m+s.levelCoverage.official,0),0);
await save('manifest',{schema:1,collectedAt:receipts.map(r=>r.retrievedAt).sort().at(-1),generatedAt:stamp,offline,stats,sources:receipts});console.log(stats);
