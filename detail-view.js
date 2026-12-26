import {artwork} from './illustrations.js';
import {displayName,nameQuality,nameQualityLabel} from './name-quality.mjs';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('zh-TW');
const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const badge=(text,tone='')=>`<span class="badge ${tone}">${esc(text)}</span>`;
const section=(title,content)=>`<section class="detail-section"><h2>${title}</h2>${content}</section>`;

export function renderMonsterDetail(m){
  const elements=['火','冰','雷','毒','聖','物理'];
  const profile=`<section class="entity-profile">${artwork('monster',m,'profile-art')}<div class="entity-heading"><div class="eyebrow">ARTALE 阿泰爾 · 怪物圖鑑</div><h1>${esc(displayName(m))}</h1><p>Lv. ${m.level} · ${esc(m.maps[0]?.split(/[：:]/)[0]||'地區未收錄')}</p></div></section>`;
  const stats=`<section class="detail-meta-panel"><div class="detail-stats">${[['HP',m.hp],['MP',m.mp],['EXP',m.exp],['物理防禦',m.pdef],['魔法防禦',m.mdef],['迴避',m.eva]].map(([name,n])=>`<div><span>${name}</span><strong>${fmt(n)}</strong></div>`).join('')}</div><p class="entity-note">來源命中需求：${esc(m.accuracy)}（來源公式，非保證值）</p></section>`;
  const resistance=`<div class="resistance-matrix">${elements.map(e=>{const r=m.resistance.find(x=>x.element===e||x.element==='全屬性');return `<div><span>${e}</span>${badge(r?r.state:'未記載',r?'green':'amber')}</div>`;}).join('')}</div><p>未記載不等於無抗性。${m.resistanceCode?'來源代碼：'+esc(m.resistanceCode):'來源抗性欄位為空。'}${m.resistance.some(x=>x.element==='治癒')?'來源記載可被治癒攻擊。':''}</p>`;
  const maps=`<div class="tags">${m.maps.length?m.maps.map((n,i)=>`<a class="map-tag" href="#map/${encodeURIComponent(m.mapIds?.[i]||n)}">▧ ${esc(n)}</a>`).join(''):'地圖尚未收錄'}</div>`;
  const drops=m.drops.length?`<div class="drop-list">${m.drops.map(n=>`<a href="#item/${encodeURIComponent(n)}">◇ ${esc(n)}</a>`).join('')}</div>`:'<p>來源尚未列出掉落清單，不能推定沒有掉落。</p>';
  const sources=`<p>資料 ID：${esc(m.sourceId||m.id)}${m.idConflict?' · 來源 ID 重複，本頁使用獨立記錄鍵':''}</p><p>${link(m.source+'?searchkey='+encodeURIComponent(m.name),'Artale Drop 原始查詢')}</p>${m.crossChecks.map(c=>`<p>${link(c.url,'ArtaleMapleStory 單筆參考')}<br>${esc(c.note)}</p>${Object.entries(c.fields).map(([k,v])=>`<p>${k.toUpperCase()}：${fmt(v)}${m[k]!==v?' · 與主要來源 '+fmt(m[k])+' 不同，保留差異':' · 與主要來源相同'}</p>`).join('')}`).join('')}<p>${link(m.name==='史萊奇'?'https://kafuffu20.com/artale/monsters/9420516/':'https://kafuffu20.com/artale/monsters/','楓情報補充查詢')}</p>`;
  const nameNote=nameQuality(m.name)!=='reviewed'?`<p>${badge(nameQualityLabel(nameQuality(m.name)),'amber')} · 來源原名：${esc(m.name)}。尚未核實正式中文名稱，保留來源與 ID。</p>`:'';
  const imageSource=m.image?`<p>${link(m.image.source,'怪物圖片來源')} · ${m.image.status==='original-source'?'Artale Drop 原站圖片':'原版圖像參考 '+esc(m.image.referenceVersion||'')}。圖片參考不作為 Artale 數值依據。</p>`:'<p>原站未提供可用圖片，保留缺圖狀態。</p>';
  return profile+stats+section('屬性抗性',resistance)+section('出沒地圖',maps)+section('掉落物 '+(m.drops.length?`<small>${m.drops.length} 種</small>`:''),drops)+section('資料來源與版本',sources+imageSource+nameNote);
}

export function renderRelatedDetail(row,kind,monsters,monsterCard){
  const isMap=kind==='map',icon=isMap?'<span class="art-frame profile-art"><span class="art-fallback" aria-hidden="true">▧</span></span>':artwork('item',row,'profile-art');
  const profile=`<section class="entity-profile">${icon}<div class="entity-heading"><div class="eyebrow">ARTALE 阿泰爾 · ${isMap?'地圖圖鑑':'道具圖鑑'}</div><h1>${esc(row.name)}</h1><p>${isMap?esc(row.region||row.name.split(/[：:]/)[0]):'掉落怪物反向查詢'} · ${row.monsters.length} 種相關怪物</p></div></section>`;
  const related=section(isMap?'出沒怪物':'掉落怪物',`<p class="related-summary">${isMap?'清單為怪物種類，不代表地圖重生隻數。':'掉落清單不代表掉落機率。'}</p><div class="monster-grid dialog-grid">${monsters.map(monsterCard).join('')}</div>`);
  const identity=isMap?section('地圖識別',`<p>${row.gameId?'參考地圖 ID：':'本站記錄鍵：'}<code>${esc(row.gameId||row.id)}</code></p><p>${row.gameId?'ID 依原版版本資料交叉對照，未聲稱已從 Artale 客戶端驗證。':'尚無唯一的版本 ID 對應，保留獨立記錄，不與其他同名地圖強行合併。'}</p><p>原始名稱：${(row.sourceNames||[]).map(esc).join('、')}</p>${row.candidates?.length?`<p>待核對 ID：${row.candidates.map(c=>esc(c.gameId)).join('、')}</p>`:''}`):'';
  return profile+(isMap&&nameQuality(row.name)!=='reviewed'?section('名稱審核',`<p>${badge(nameQualityLabel(nameQuality(row.name)),'amber')} · 原始名稱保留，尚未核實正式中文名稱。</p>`):'')+identity+related+section('資料來源',`<p>${link('https://a2983456456.github.io/artale-drop/','Artale Drop')}</p>${isMap?(row.sources||[]).map(u=>`<p>${link(u,'地圖名稱與地區參考')}</p>`).join(''):''}`);
}
