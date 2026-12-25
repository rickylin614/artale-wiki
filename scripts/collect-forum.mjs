import * as c from'cheerio';import {mkdir,writeFile,readFile}from'node:fs/promises';
import {setTimeout as delay}from'node:timers/promises';
import {createHash}from'node:crypto';
await mkdir('.cache/forum',{recursive:true});
const found=new Map();const excluded=[];
const relevant=/練功|練等|新手|養成|祝福|BUFF|buff|Buff|平民|會心|配裝|配點|皇家|烈焰|閃雷|掉落|怪物|地圖|裝備|項鍊|炎盔|抗性/;
const offline=process.argv.includes('--offline');
if(offline){const audit=JSON.parse(await readFile('data/forum-audit.json','utf8')),articles=JSON.parse(await readFile('data/articles.json','utf8'));for(const p of [...articles,...audit.excluded])found.set(p.id,{id:p.id,title:p.title,url:`https://forum.gamer.com.tw/C.php?bsn=79354&snA=${p.id}`});}
for(let page=1;!offline&&page<=8;page++){
 await delay(1500);const url=`https://forum.gamer.com.tw/B.php?bsn=79354&subbsn=12&page=${page}`;const r=await fetch(url);if(!r.ok)throw Error('forum listing '+r.status+'; stopped without retry');const $=c.load(await r.text());
 $('.b-list__main__title').each((i,e)=>{let title=$(e).text().trim(),href=$(e).attr('href'),row=$(e).closest('tr').text();if(!href?.includes('bsn=79354'))return;const id=new URL(href,'https://forum.gamer.com.tw/').searchParams.get('snA');if(!/^【(攻略|問題)】/.test(title)||!relevant.test(title)){excluded.push({id,title,reason:'非攻略／遊戲機制問題，或與資料庫、養成主題無關'});return;}if(!found.has(id))found.set(id,{id,title,url:`https://forum.gamer.com.tw/C.php?bsn=79354&snA=${id}`});});
}
for(const p of found.values()){
 try{let html;if(offline)html=await readFile('.cache/forum/'+p.id+'.html','utf8');else{await delay(1500);const r=await fetch(p.url);if(r.status===429)throw Error('RATE_LIMIT_STOP');if(!r.ok)throw Error(r.status);html=await r.text();await writeFile('.cache/forum/'+p.id+'.html',html);}p.sha256=createHash('sha256').update(html).digest('hex');const $=c.load(html);let ld;for(const e of $('script[type="application/ld+json"]')){try{const d=JSON.parse($(e).text());if(d.datePublished)ld=d;}catch{}}
 p.published=ld?.datePublished?.slice(0,10)||$('.c-post__header__info [data-mtime]').first().attr('data-mtime')?.slice(0,10)||null;p.updated=ld?.dateModified?.slice(0,10)||$('.c-post__header__info').first().text().match(/2026-\d{2}-\d{2}/)?.[0]||p.published;p.author=ld?.author?.name||$('.c-post__header__author').first().text().trim();p.title=$('title').text().split(' @')[0]||p.title;p.type=p.title.startsWith('【攻略】')?'攻略':'問題';p.review='僅收錄索引；尚未轉成練功結論';p.checkedAt=new Date().toISOString().slice(0,10);
 if(['12224','12196'].includes(p.id)){p.excluded=true;p.reason='平衡訴求或改版前猜測，無可整理的攻略結論';}
 if(!p.updated||p.updated<'2026-06-28'){p.excluded=true;p.reason='日期未確認或超過180天';}
 else if(p.updated<'2026-11-24'){p.excluded=true;p.reason='早於11/24技改，無後續更新；不列入現行養成索引';}
 }catch(e){if(e.message==='RATE_LIMIT_STOP')throw Error('HTTP 429: stopped; previous published snapshot preserved');p.excluded=true;p.reason='讀取失敗：'+e.message;}
}
const articles=[...found.values()].filter(p=>!p.excluded).sort((a,b)=>b.updated.localeCompare(a.updated));
await writeFile('data/articles.json',JSON.stringify(articles));await writeFile('data/forum-audit.json',JSON.stringify({checkedAt:new Date().toISOString(),listingPages:8,scope:'Artale 分板（subbsn=12）；僅攻略與遊戲機制問題',maxAgeDays:180,articles:articles.length,excluded:[...found.values()].filter(p=>p.excluded).map(({id,title,reason})=>({id,title,reason})),excludedCategories:excluded.length}));
console.log(JSON.stringify({accepted:articles.length,titles:articles.map(p=>[p.id,p.updated,p.title])}));
