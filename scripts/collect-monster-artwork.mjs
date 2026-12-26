import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

const sourceRoot='https://a2983456456.github.io/artale-drop/';
await fs.mkdir('.cache',{recursive:true});await fs.mkdir('assets/monsters',{recursive:true});
async function cachedJson(file,url){try{return JSON.parse(await fs.readFile(file,'utf8'));}catch{const r=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(`${r.status}: ${url}`);const value=await r.json();await fs.writeFile(file,JSON.stringify(value));return value;}}
const monsters=JSON.parse(await fs.readFile('data/monsters.json','utf8'));
const tree=await cachedJson('.cache/artale-drop-tree.json','https://api.github.com/repos/a2983456456/artale-drop/git/trees/main?recursive=1');
if(tree.truncated)throw Error('Incomplete source image inventory');
const files=new Map(tree.tree.filter(x=>x.type==='blob').map(x=>[x.path,x]));
const gms=await cachedJson('.cache/gms95-mobs.json','https://maplestory.io/api/GMS/95/mob');
const tms=await cachedJson('.cache/tms209-mobs.json','https://maplestory.io/api/TMS/209/mob');
const inventories=[{region:'GMS',version:'95',ids:new Set(gms.map(m=>String(m.id)))},{region:'TMS',version:'209',ids:new Set(tms.map(m=>String(m.id)))}];
let previous;try{previous=JSON.parse(await fs.readFile('data/monster-artwork.json','utf8'));}catch{}
const records={},failures=[];let next=0,done=0,blocked=false;
async function getPng(url,expectedBlob){
 if(blocked)throw Error('Source requested stop');const r=await fetch(url,{signal:AbortSignal.timeout(20000)});
 if([403,429].includes(r.status)){blocked=true;throw Error(`Collection stopped: ${r.status}`);}if(!r.ok)return null;
 const b=Buffer.from(await r.arrayBuffer());if(b.length<13||b.length>5000000)return null;
 const png=b.subarray(0,8).toString('hex')==='89504e470d0a1a0a',gif=/^GIF8[79]a$/.test(b.toString('ascii',0,6));if(!png&&!gif)return null;
 if(expectedBlob){const hash=createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');if(hash!==expectedBlob)throw Error('Image changed since source inventory');}
 return {bytes:b,width:png?b.readUInt32BE(16):b.readUInt16LE(6),height:png?b.readUInt32BE(20):b.readUInt16LE(8),extension:png?'png':'gif'};
}
async function worker(){while(next<monsters.length&&!blocked){const m=monsters[next++],old=previous?.records[m.id];try{
 if(old&&(!files.has('image/'+m.name+'.png')||old.status==='original-source')){try{await fs.access(old.src);records[m.id]=old;done++;continue;}catch{}}
 let image,source,kind,version;const originalUrl=sourceRoot+'image/'+encodeURIComponent(m.name)+'.png',entry=files.get('image/'+m.name+'.png');
 if(entry){image=await getPng(originalUrl,entry.sha);if(image){source=originalUrl;kind='original-source';}}
 if(!image){for(const inventory of inventories){if(!inventory.ids.has(String(Number(m.sourceId))))continue;const url=`https://maplestory.io/api/${inventory.region}/${inventory.version}/mob/${Number(m.sourceId)}/icon`;image=await getPng(url);if(image){source=url;kind='legacy-art-reference';version=inventory.region+' '+inventory.version;break;}}}
 if(image){const src='./assets/monsters/'+m.id+'.'+image.extension;await fs.writeFile(src,image.bytes);records[m.id]={src,source,originalUrl,status:kind,...(version?{referenceVersion:version}:{}),width:image.width,height:image.height,bytes:image.bytes.length};}
 else failures.push({id:m.id,name:m.name,reason:'No image returned by the inventoried sources'});
 }catch(e){failures.push({id:m.id,name:m.name,reason:e.message});}done++;if(done%100===0)console.log(`${done}/${monsters.length}: ${Object.keys(records).length} images`);
}}
await Promise.all(Array.from({length:4},worker));
const counts={total:monsters.length,available:Object.keys(records).length,originalSource:Object.values(records).filter(x=>x.status==='original-source').length,legacyReference:Object.values(records).filter(x=>x.status==='legacy-art-reference').length,missing:monsters.length-Object.keys(records).length};
const result={schema:1,collectedAt:new Date().toISOString(),sourceRoot,sourceRevision:tree.sha,counts,records,failures,blocked};
await fs.writeFile('data/monster-artwork.json',JSON.stringify(result));
await fs.writeFile('data/monsters.json',JSON.stringify(monsters.map(m=>({...m,image:records[m.id]||null}))));
const manifest=JSON.parse(await fs.readFile('data/manifest.json','utf8'));manifest.stats.monsterImages=counts.available;await fs.writeFile('data/manifest.json',JSON.stringify(manifest));
console.log(JSON.stringify({counts,failures:failures.slice(0,15),blocked},null,2));if(blocked)process.exitCode=1;
