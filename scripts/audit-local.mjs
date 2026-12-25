// Read-only, bounded inventory. No process memory, executable inspection, decryption,
// credentials, webview data, audio, or cache changes. Local details stay in .cache.
import {readdir,stat,open,readFile,mkdir,writeFile} from 'node:fs/promises';import path from 'node:path';
const root=path.join(process.env.USERPROFILE,'AppData/LocalLow/nexon/MapleStory Worlds');
const counts={},signatures={},matches=[];let seen=0,plain=0;
async function walk(dir,depth=0){if(depth>5||seen>12000)return;for(const e of await readdir(dir,{withFileTypes:true})){if(seen++>12000)return;const file=path.join(dir,e.name);if(e.isDirectory()){if(!/backtrace|Vuplex|audio|Unity/i.test(e.name))await walk(file,depth+1);continue;}const ext=path.extname(e.name).toLowerCase()||'(none)';counts[ext]=(counts[ext]||0)+1;
 if(ext==='.bincache'&&Object.keys(signatures).length<4){const f=await open(file);const b=Buffer.alloc(16);await f.read(b,0,16,0);await f.close();signatures[b.subarray(0,8).toString('hex')]=(signatures[b.subarray(0,8).toString('hex')]||0)+1;}
 if(/\.(json|csv|tsv|xml|txt|lua)$/i.test(e.name)&&!/(option|account|token|user|session|log)/i.test(e.name)){const s=await stat(file);if(s.size>2000000)continue;plain++;const t=await readFile(file,'utf8');if(/elemAttr|elementResistance|resistance|monster.*attribute/i.test(t))matches.push({file,bytes:s.size});}
 }}
await mkdir('.cache',{recursive:true});await walk(root);await writeFile('.cache/local-audit.json',JSON.stringify({at:new Date().toISOString(),counts,signatures,plain,matches},null,2));
console.log(JSON.stringify({filesInspected:seen,extensions:counts,plainFilesChecked:plain,matchingPlainTables:matches.length,conclusion:matches.length?'Potential readable data requires validation':'No readable monster-resistance table found. Binary caches not unpacked or decrypted.'}));
