import {artwork} from './illustrations.js';
import {displayName,nameQuality,nameQualityLabel} from './name-quality.mjs';
import {resolveMap} from './scripts/map-catalog.mjs';
import {renderMonsterDetail,renderRelatedDetail} from './detail-view.js';
import {initializeSiteControls,closeGlobalSearch} from './site-controls.js';
import { renderSkillDetail, selectSkillLevel, renderSkillCard } from './skill-view.js';
import { CLASS_GROUPS, FILTER_DEFAULTS, articleMatchesTopic, buildFilterPanel, changeChip, chipGroup, classGroupFor, itemCategory, jobsForFamily, regionMatches, skillLanding } from './filters.js';
const $=s=>document.querySelector(s);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('zh-TW');
const ext=(url,label)=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)} ↗</a>`;
const badge=(t,c='')=>`<span class="badge ${c}">${escape(t)}</span>`;
const sections=[['home','◈','冒險總覽'],['monsters','♧','怪物與掉落'],['items','◇','道具反查'],['maps','▧','地圖圖鑑'],['skills','✧','職業技能'],['leveling','↗','練功與養成'],['articles','▤','攻略與問答'],['sources','◎','來源與版本']];
const labels=Object.fromEntries(sections.map(s=>[s[0],s[2]]));
const state = { page: 'home', ...FILTER_DEFAULTS };
let lastCatalogHash = '#home';
let db,byId,routeId,routeKind;
const nf=(a,b)=>a.name.localeCompare(b.name,'zh-Hant');
function nav(){
  const groups=[['總覽',['home']],['資料庫',['monsters','items','maps','skills']],['冒險攻略',['leveling','articles']],['關於本站',['sources']]];
  const counts={monsters:db.manifest.stats.monsters,items:db.manifest.stats.items,maps:db.manifest.stats.maps,skills:db.manifest.stats.skills,articles:db.articles.length};
  $('#nav').innerHTML=groups.map(([title,ids])=>`<div class="nav-group-label">${title}</div>${ids.map(id=>{const [,icon,label]=sections.find(s=>s[0]===id);return `<a href="#${id}" class="nav-link ${state.page===id?'active':''}" aria-label="${label}" ${state.page===id?'aria-current="page"':''}><span class="nav-icon" aria-hidden="true">${icon}</span><span class="nav-label">${label}</span>${counts[id]?`<span class="nav-count" aria-hidden="true">${fmt(counts[id])}</span>`:''}</a>`;}).join('')}`).join('');
  $('#quick-nav').innerHTML=[['home','冒險首頁'],['monsters','怪物圖鑑'],['maps','地圖'],['items','道具反查'],['skills','職業技能'],['leveling','練功推薦'],['articles','攻略問答']].map(([id,label])=>`<a href="#${id}" class="${state.page===id?'active':''}" ${state.page===id?'aria-current="page"':''}>${label}</a>`).join('');
}
const pageHead=(eye,title,desc)=>`<div class="page-head"><div class="eyebrow">${eye}</div><h1>${title}</h1><p>${desc}</p></div>`;
const empty=()=>`<div class="empty"><span>⌕</span><h3>還沒找到這筆資料</h3><p>試著縮短關鍵字或放寬篩選；未收錄不代表遊戲中不存在。</p><button class="button secondary" data-action="reset">清除篩選</button></div>`;
const note=(t)=>`<div class="notice"><span>ⓘ</span><p>${t}</p></div>`;
const searchInput=(placeholder)=>`<label class="searchbox"><span aria-hidden="true">⌕</span><input type="search" id="query" data-filter="q" value="${escape(state.q)}" placeholder="${placeholder}" autocomplete="off" aria-label="${placeholder}"><kbd>/</kbd></label>`;
function home(){
 const sg=db.monsters.filter(m=>m.maps.some(n=>n.startsWith('新加坡'))).slice(0,4);
 return `<div class="welcome-line"><span>FIELD NOTES / 繁中 Artale</span><span><i class="live-dot"></i> 資料檢視 ${db.manifest.collectedAt.slice(0,10).replaceAll('-','.')}</span></div><section class="hero"><div class="hero-copy"><div class="eyebrow">給每一位重新出發的冒險家</div><h1>下一站，<br>去哪裡練功<span>？</span></h1><p>從第一隻嫩寶，到烏魯城的下一場冒險。<br>把怪物、技能與練功路線，收進同一本筆記。</p><div class="hero-actions"><a class="button" href="#leveling">找到我的練功路線 <span>↗</span></a><a class="text-link" href="#monsters">查詢怪物掉落 →</a></div><div class="hero-caption">依玩法與預算整理 · 每筆資料保留出處</div></div><div class="hero-art" aria-hidden="true">${artwork('monster',{name:'綠水靈'},'hero-creature creature-slime')}${artwork('monster',{name:'菇菇寶貝'},'hero-creature creature-mushroom')}<div class="sun"></div><div class="orbit"></div><div class="hill hill-back"></div><div class="hill hill-front"></div><div class="tree tree-one"></div><div class="tree tree-two"></div><div class="tree tree-three"></div><div class="floating-label label-one">✧ 探索新的可能</div><div class="floating-label label-two"><span>LV. 120+</span> 新加坡 · 幽靈船</div><div class="map-pin">✦</div><div class="art-coordinates">25° 03′ N<br>ADVENTURE CONTINUES</div></div></section>
 <section class="stats" aria-label="資料收錄統計">${[['怪物資料',db.manifest.stats.monsters,'monsters'],['掉落道具',db.manifest.stats.items,'items'],['探索地圖',db.manifest.stats.maps,'maps'],['職業技能',db.manifest.stats.skills,'skills']].map(([l,n,p])=>`<a href="#${p}"><span>${l}</span><strong>${fmt(n)}</strong><small>檢視圖鑑 ↗</small></a>`).join('')}</section>
 <div class="home-grid"><section><div class="section-title"><div><div class="eyebrow">PLAY YOUR WAY</div><h2>按你的步調，選一條路</h2></div><a href="#leveling">全部路線 ↗</a></div><div class="path-cards"><a href="#leveling?budget=beginner" class="path-card"><div class="path-icon">♧</div><span class="card-number">01 / 慢慢累積</span><h3>純新手，從零開始</h3><p>成長箱、任務與省水地圖。<br>先站穩，再往下一張圖。</p><span class="card-link">查看省錢路線 →</span></a><a href="#leveling?budget=funded" class="path-card funded"><div class="path-icon">✧</div><span class="card-number">02 / 多一點餘裕</span><h3>有預算，練得有效率</h3><p>裝備強化、拆屋與會心增益。<br>把花費和實際收益一起算。</p><span class="card-link">比較進階配置 →</span></a></div></section><section class="update-card"><div class="eyebrow">VERSION NOTE / 11.24</div><h2>技能變了，<br>路線也要跟著更新。</h2><p>17 個進階職業與初心技能，逐級比較效果。官方、來源參考與待確認資料分別標示。</p><a href="#skills">查看技能與官方對照 <span>↗</span></a><span class="update-star" aria-hidden="true">✳</span></section></div>
 <div class="home-grid bottom-grid"><section><div class="section-title"><div><div class="eyebrow">KNOW BEFORE YOU GO</div><h2>新地圖抗性，先看證據</h2></div><a href="#monsters?region=新加坡">新加坡圖鑑 ↗</a></div><div class="compact-monsters">${sg.map(m=>`<a href="#monster/${m.id}">${artwork('monster',m,'mini-avatar')}<span><strong>${escape(m.name)}</strong><small>Lv.${m.level} · HP ${fmt(m.hp)}</small></span>${badge(m.resistance.length?'來源有記載':'抗性未知',m.resistance.length?'green':'amber')}<span>↗</span></a>`).join('')}</div><p class="muted small">空白欄位不等於無抗性。點開怪物可看逐屬性記載與原始來源。</p></section><section><div class="section-title"><div><div class="eyebrow">COMMUNITY READS</div><h2>近期攻略筆記</h2></div><a href="#articles">更多文章 ↗</a></div><div class="reading-list">${db.articles.filter(a=>a.type==='攻略').slice(0,3).map(a=>`<a href="${escape(a.url)}" target="_blank" rel="noopener noreferrer"><time>${a.updated.replaceAll('-','.')}</time><strong>${escape(a.title.replace(/^【攻略】/,''))}</strong><span>↗</span></a>`).join('')}</div></section></div>`;
}
function filters() {
  return buildFilterPanel(db, state, searchInput);
}
function render(){
  nav();$('#breadcrumb').textContent='冒險資料庫 / '+labels[state.page];document.body.dataset.page=state.page;let html='';
  if(state.page==='home')html=home();
  if(state.page==='monsters')html=pageHead('ARTALE 阿泰爾 · 資料庫','怪物圖鑑','依地區、等級與屬性找怪物，查詢血量、經驗與掉落物。')+filters()+note('「未記載」不等於沒有抗性；資料收錄不代表目前繁中服已開放。已收錄 1,008 筆怪物圖片；26 筆舊活動字母怪的原圖仍缺。')+'<div id="results" aria-live="polite"></div>';
  if(state.page==='items')html=pageHead('ARTALE 阿泰爾 · 資料庫','道具圖鑑','搜尋裝備、卷軸與素材，反查掉落怪物及出沒地圖。')+filters()+'<div id="results" aria-live="polite"></div>';
  if(state.page==='maps')html=pageHead('ARTALE 阿泰爾 · 資料庫','地圖圖鑑','依地區探索下一張地圖，查看出沒怪物與等級。')+filters()+'<div id="results" aria-live="polite"></div>';
  if(state.page==='skills')html=pageHead('ARTALE 阿泰爾 · 資料庫','技能','選擇職業，查看一轉到四轉的所有技能與每個等級的效果。')+filters()+`<details class="catalog-note"><summary>ⓘ 版本與逐級資料說明</summary>${note('每個技能皆可選擇 Lv.1 到滿級。數值區分官方記載與來源參考，未確認的等級保持待確認。')}</details>`+'<div id="results" aria-live="polite"></div>';
  if(state.page==='leveling')html=pageHead('ARTALE 阿泰爾 · 冒險攻略','練功推薦','從零開始，或多一點預算。按職業、等級與玩法找適合你的路線。')+`<div class="budget-tabs" role="group" aria-label="預算選擇">${[['all','全部玩法'],['beginner','♧ 純新手 · 省錢養成'],['funded','✧ 有錢老闆 · 裝備與服務']].map(([v,l])=>`<button data-budget="${v}" class="${state.budget===v?'selected':''}" aria-pressed="${state.budget===v}">${l}</button>`).join('')}</div>`+filters()+note('等級帶為參考，實際效率受職業、命中、裝備與增益影響。不同版本的建議另外標註日期。')+'<div id="results" aria-live="polite"></div>'+buffSection()+calculator();
  if(state.page==='articles')html=pageHead('ARTALE 阿泰爾 · 冒險攻略','攻略與問答','精選職業攻略、練功心得與機制提問，保留原作者與文章連結。')+filters()+note(`目前收錄 ${db.articles.length} 篇攻略與問題文章；提問內容不視為已證實的結論。`)+'<div id="results" aria-live="polite"></div>';
  if(state.page==='sources')html=sources();
  $('#content').innerHTML=html;if($('#results'))renderResults();
}
function pageSlice(list,draw){const size=24,total=Math.ceil(list.length/size);state.pageNum=Math.min(state.pageNum,Math.max(total,1));return `<div class="result-heading"><span>找到 <strong>${fmt(list.length)}</strong> 筆資料</span><span>第 ${state.pageNum} / ${Math.max(total,1)} 頁</span></div>${list.length?draw(list.slice((state.pageNum-1)*size,state.pageNum*size)):empty()}${total>1?`<div class="pagination"><button data-action="prev" ${state.pageNum<=1?'disabled':''}>← 上一頁</button><span>${state.pageNum} / ${total}</span><button data-action="next" ${state.pageNum>=total?'disabled':''}>下一頁 →</button></div>`:''}`;}
const matches=(text)=>text.toLowerCase().includes(state.q.trim().toLowerCase());
const findM=(id)=>byId.get(id);
function renderResults() {
  let output = '';
  if (state.page === 'monsters') {
    const list = db.monsters.filter((m) => {
      const text = [m.name, m.id, ...m.drops, ...m.maps, ...(m.name === '刺鰭魚之屋' ? ['魚屋'] : [])].join(' ');
      const category = !state.category || (state.category === 'drops' && m.drops.length) || (state.category === 'unknown' && m.resistanceStatus === 'unknown') || (state.category === 'heal' && m.resistance.some((r) => r.element === '治癒'));
      const element = !state.element || m.resistance.some((r) => r.element + r.state === state.element || (r.element === '全屬性' && state.element.endsWith('抗性')));
      return (state.showAll || m.drops.length || m.maps.length) && matches(text) && category && element && ((!state.region && !state.regionGroup) || m.maps.some((n) => regionMatches(n.split(/[：:]/)[0], state))) && (state.min === '' || m.level >= Number(state.min)) && (state.max === '' || m.level <= Number(state.max));
    }).sort((a, b) => a.level - b.level || nf(a, b));
    output = pageSlice(list, (rows) => `<div class="monster-grid">${rows.map(monsterCard).join('')}</div>`);
  }
  if (state.page === 'items') {
    const list = db.items.filter((i) => matches(i.name) && (!state.category || itemCategory(i) === state.category)).sort((a,b)=>{const popular=['紅色藥水','橘色藥水','白色藥水','藍色藥水','活力藥水','特殊藥水','超級藥水','烤鰻魚','清晨之露','黃昏之露'];const rank=n=>popular.includes(n)?popular.indexOf(n):-1;return (rank(a.name)<0?99:rank(a.name))-(rank(b.name)<0?99:rank(b.name))||nf(a,b);});
    output = pageSlice(list, (rows) => `<div class="item-grid">${rows.map((i) => `<a class="item-card" href="#item/${encodeURIComponent(i.name)}">${artwork('item',i,'item-symbol')}<div><h3>${escape(i.name)}</h3><p>${i.monsters.length} 種掉落怪物</p><small>${i.monsters.slice(0, 3).map((id) => escape(findM(id)?.name)).join(' · ')}</small></div><span>↗</span></a>`).join('')}</div>`);
  }
  if (state.page === 'maps') {
    const list = db.maps.filter((m) => regionMatches(m.region, state) && matches([m.name,m.id,m.gameId,...(m.aliases||[])].join(' ') + ' ' + m.monsters.map((id) => findM(id)?.name).join(' ')) && m.monsters.some((id) => {
      const level = findM(id)?.level;
      return (state.min === '' || level >= Number(state.min)) && (state.max === '' || level <= Number(state.max));
    })).sort(nf);
    output = pageSlice(list, (rows) => `<div class="item-grid">${rows.map((m) => `<a class="item-card" href="#map/${encodeURIComponent(m.id)}"><span class="item-symbol">▧</span><div>${badge(m.region)}<h3>${escape(m.name.split(/[：:]/).slice(1).join('：') || m.name)}</h3><p>${m.monsters.length} 種怪物 · Lv.${Math.min(...m.monsters.map((id) => findM(id)?.level || 0))}–${Math.max(...m.monsters.map((id) => findM(id)?.level || 0))}</p><small>${m.monsters.slice(0, 3).map((id) => escape(findM(id)?.name)).join(' · ')}</small><small class="map-identity">${m.gameId?'地圖 ID '+escape(m.gameId):'記錄鍵 '+escape(m.id)}</small></div><span>↗</span></a>`).join('')}</div>`);
  }
  if (state.page === 'skills') {
  if (!state.family && !state.job && !state.q.trim()) {
    $('#results').innerHTML = skillLanding();
    return;
  }
  const list = db.skills.filter((j) => (!state.family || classGroupFor(j.id, db)?.name === state.family) && (!state.job || j.name === state.job)).flatMap((j) => j.skills.map((s) => ({ ...s, job: j.name, jobId: j.id }))).filter((s) => matches(s.name + ' ' + s.job) && (!state.tier || String(s.tier) === state.tier) && (!state.sourceStatus || s.status === state.sourceStatus));
  const selection = state.job ? `<div class="selection-summary"><span>${escape(state.family)}</span><strong>${escape(state.job)}</strong><small>${state.tier ? state.tier + ' 轉技能' : '全部轉職階段'}</small></div>` : '<div class="selection-summary"><strong>技能搜尋</strong><small>依關鍵字查找各職業技能</small></div>';
  const grid = (rows) => `<div class="skill-grid">${rows.map(renderSkillCard).join('')}</div>`;
  if (state.job) {
    const stages = [...new Set(list.map((s) => s.tier))].sort((a, b) => a - b);
    output = selection + `<div class="result-heading"><span>共 <strong>${list.length}</strong> 個技能</span><span>點選技能，查看每個等級</span></div>` + (list.length ? stages.map((tier) => {
      const rows = list.filter((s) => s.tier === tier);
      return `<section class="skill-stage"><div class="skill-stage-heading"><h2>${tier === 0 ? '初心技術' : ['','一轉技能','二轉技能','三轉技能','四轉技能'][tier] || tier + ' 轉技能'}</h2><span>${rows.length} 個技能</span></div>${grid(rows)}</section>`;
    }).join('') : empty());
  } else output = selection + pageSlice(list, grid);
}

  if (state.page === 'leveling') {
    const list = db.guides.guides.filter((g) => {
      const job = g.jobs.includes('全部') || (state.job ? g.jobs.includes(state.job) : !state.family || g.jobs.some((j) => classGroupFor(j, db)?.name === state.family));
      const mode = !state.mode || (state.mode === '組隊' ? /組隊|團練/.test(g.mode) : g.mode.includes(state.mode));
      return (state.budget === 'all' || g.budget.includes(state.budget)) && job && mode && (state.min === '' || Number(state.min) >= g.min && Number(state.min) <= g.max) && matches(g.name + ' ' + g.map + ' ' + g.summary + ' ' + g.mode);
    });
    output = `<div class="result-heading"><span><strong>${list.length}</strong> 條適用路線</span><span>養成依據更新至 2026.12.17</span></div>${list.length ? `<div class="route-grid">${list.map((g) => `<article class="route-card"><div class="route-top"><span class="route-level">LV. ${g.min}–${g.max}</span>${badge(g.cost + '花費', g.cost === '高' ? 'amber' : 'green')}</div><h2>${escape(g.name)}</h2><div class="route-map">▧ ${escape(g.map)}</div><p>${escape(g.summary)}</p><div class="tags">${badge(g.mode)}${badge(g.jobs.join(' / '))}${badge(g.evidence)}</div><details><summary>適用條件與限制 <span>＋</span></summary><ul>${g.conditions.map((t) => `<li>${escape(t)}</li>`).join('')}</ul></details><div class="source-line"><time>${g.updated}</time>${ext(g.source, '原文依據')}${(g.extraSources || []).map((u, i) => ext(u, '補充' + (i + 1))).join('')}</div></article>`).join('')}</div>` : empty()}`;
  }
  if (state.page === 'articles') {
    const list = db.articles.filter((a) => (!state.type || state.type === a.type) && articleMatchesTopic(a, state.topic) && matches(a.title));
    output = pageSlice(list, (rows) => `<div class="article-list">${rows.map((a) => `<article><div>${badge(a.type, a.type === '攻略' ? 'green' : '')}<time>${a.updated}</time></div><h2>${ext(a.url, a.title.replace(/^【(攻略|問題)】/, ''))}</h2><p>${escape(a.review)}</p><span class="muted small">原文作者：${escape(a.author || '請見原文')} · 最後檢視 ${a.checkedAt}</span></article>`).join('')}</div>`);
  }
  $('#results').innerHTML = output;
}
function monsterCard(m){return `<a href="#monster/${m.id}" class="monster-card"><div class="monster-top">${artwork('monster',m,'monster-avatar')}<span class="level">LV. ${m.level}</span></div><h3>${escape(displayName(m))}</h3>${nameQuality(m.name)!=='reviewed'?`<p class="name-quality">${badge(nameQualityLabel(nameQuality(m.name)),'amber')}</p>`:''}<div class="monster-numbers"><span>HP <strong>${fmt(m.hp)}</strong></span><span>EXP <strong>${fmt(m.exp)}</strong></span></div><div class="tags">${m.resistance.length?m.resistance.map(r=>badge(r.element+r.state,r.state==='弱點'?'blue':'')).join(''):badge('抗性未知','amber')}</div><div class="monster-bottom"><span>${escape(m.maps[0]||'地圖未收錄')}</span><span>${m.drops.length?m.drops.length+' 掉落':'掉落未記載'} ↗</span></div></a>`;}
function buffSection(){return `<section class="subsection"><div class="section-title"><div><div class="eyebrow">BUILD YOUR SUPPORT</div><h2>會心、祈禱，先租還是自己練？</h2></div></div><p class="muted">祝福系統已有角色內養成方案。先算租用效益，再決定是否投入另一隻角色；下面是純增益養成路線的門檻。</p><div class="buff-table table-wrap"><table><thead><tr><th>增益</th><th>參考養成</th><th>用途與取捨</th></tr></thead><tbody>${db.guides.buffs.map(b=>`<tr><td><strong>${escape(b.name)}</strong><small>${escape(b.role)}</small></td><td>${escape(b.job)} Lv.${b.level}<small>技能 ${b.skillLevel} 級</small></td><td>${escape(b.note)}</td></tr>`).join('')}</tbody></table></div><p class="small muted">依據 ${ext('https://forum.gamer.com.tw/C.php?bsn=79354&snA=12052','12/14 祝福養成攻略')}。養成等級依投點順序而變；技能書、前置與祝福解鎖條件請對照遊戲及官方。</p></section>`;}
function calculator(){return `<section class="calculator subsection"><div><div class="eyebrow">MAKE IT YOUR OWN</div><h2>拆屋／租會心，真的有比較划算嗎？</h2><p>填你自己量到的 10 分鐘結果。只比較經驗與楓幣，不預設職業增傷倍率。</p><p class="small muted">先用短時段驗證命中、清怪拍數、組隊分經驗與服務穩定度。裝備費請只計入這次比較的攤提額。</p></div><form id="cost-form"><div class="calc-fields">${[['baseExp','自行練 10 分鐘經驗','1000000'],['serviceExp','加服務 10 分鐘經驗','1500000'],['baseCost','自行練每小時淨支出','500000'],['serviceCost','加服務每小時淨支出','2000000']].map(([n,l,v])=>`<label>${l}<input name="${n}" type="number" min="0" step="1" value="${v}" required></label>`).join('')}</div><button class="button" type="submit">用我的數字比較 ↗</button><output id="cost-result" aria-live="polite">範例數字可自行更改，並非遊戲實測。</output></form></section>`;}
function nameAuditSection(){const audit=db.nameAudit;const labels={monsters:'怪物',maps:'地圖',items:'道具',skills:'技能',legacy:'原版參考'};return `<section class="subsection" id="name-audit"><h2>名稱審核</h2><p>已檢查 ${fmt(audit.totalNames)} 個主要名稱：${audit.counts.encoding||0} 筆編碼異常、${audit.counts.placeholder||0} 筆疑似占位名稱、${audit.counts.test||0} 筆來源測試名稱、${audit.counts.untranslated||0} 筆中文名稱待核對、${audit.counts.symbolic||0} 筆來源問號名稱。</p><p>${escape(audit.note)}</p><details><summary>查看 ${audit.issues.length} 筆待核對名稱</summary><div class="table-wrap"><table><thead><tr><th>分類</th><th>來源原名</th><th>識別碼</th><th>審核標記</th></tr></thead><tbody>${audit.issues.map(r=>`<tr><td>${labels[r.category]}</td><td>${['monsters','maps','skills'].includes(r.category)?`<a href="#${{monsters:'monster',maps:'map',skills:'skill'}[r.category]}/${encodeURIComponent(r.id)}">${escape(r.name)}</a>`:escape(r.name)}</td><td>${escape(r.id)}</td><td>${escape(r.label)}</td></tr>`).join('')}</tbody></table></div></details><p>${ext('./data/name-audit.json','完整名稱審核紀錄')}</p></section>`;}
function sources(){return pageHead('ARTALE 阿泰爾 · 資料來源','資料來源','查得到來源、辨認版本，也清楚知道哪些地方還沒有答案。')+`<div class="source-overview">${badge('檢視日期 '+db.manifest.collectedAt.slice(0,10),'green')}${badge('11/24 技改基準')}${badge(db.articles.length+' 篇論壇選文')}</div><div class="source-grid">${[
 ['Artale Drop','https://a2983456456.github.io/artale-drop/','公開怪物、掉落與地圖資料；只轉換事實欄位。空白抗性及空白掉落維持未知，並非已測得無抗性或不掉落。'],
 ['Artale 官方技能調整','https://artale.live/tw/patch-notes/cygnus-knights/flamewizard','逐職業解析官方改版頁的逐級數值陣列，保留前後比較；區間與條件表不推算為技能等級。'],
 ['阿泰爾技能模擬器','https://jonesgoober8433-lab.github.io/boa19950303-artale/index.html','以11/24版本的公開技能事實作索引基底。只解析資料常數，不執行下載的程式；官方頁確認的項目另標示。'],
 ['ArtaleMapleStory.com','https://www.artalemaplestory.com/zh','僅針對6隻新加坡怪物交叉核對 HP、EXP 並連回單筆頁面；不鏡像其完整編排與資料庫。'],
 ['巴哈姆特 Artale 分板','https://forum.gamer.com.tw/B.php?bsn=79354&subbsn=12','篩選攻略與養成／機制問題；取首篇更新日期，排除閒聊、其他伺服器與超過180天的內容。摘要與編輯建議分別標註。'],
 ['楓情報 Kafuffu','https://kafuffu20.com/artale/','補充查詢入口。使用條款限制大量自動擷取、鏡像與資料庫匯入；本站提供連結，不匯入整站內容。'],
 ['楓葉之城（原版參考）','http://www.crazygame.idv.tw/maple/','舊版楓之谷的事實表另行收錄。絕不直接覆寫 Artale 怪物數值，也不作當前版本的練功推薦。']
 ].map(([n,u,t])=>`<article class="source-card"><div class="eyebrow">REFERENCE</div><h2>${ext(u,n)}</h2><p>${t}</p></article>`).join('')}</div>${nameAuditSection()}<section class="subsection"><h2>本機快取檢查結果</h2>${note('已對 MapleStory Worlds 相關快取做有範圍的唯讀盤點；未找到可驗證的明文怪物抗性表。二進位快取未解密，亦未讀取遊戲記憶體。這不能證明抗性資料不存在，只表示本次尚未取得。')}<p>未確認的怪物屬性繼續標記未知。若日後取得官方或可公開驗證的資料，再逐項補入並保留來源。</p></section><section class="subsection"><h2>收錄規則與排除紀錄</h2><div class="policy-grid"><article><h3>版本先於結論</h3><p>近期文章也可能寫著舊機制。遇到後續修正時，採用修正日期；不同職業、裝備與增益下的經驗量不直接互比。</p></article><article><h3>未知不是一般 ×1</h3><p>每一個元素單獨顯示已記載／未記載。即使來源列出火抗，也不能推定其他元素皆正常。</p></article><article><h3>編輯情境有標示</h3><p>有錢老闆的裝備、拆屋與租用情境由本站歸納。費用與效率由你的實測決定，不捏造市場行情。</p></article></div><ul>${db.guides.excludedExamples.map(e=>`<li>${ext(e.url,e.title)}：${escape(e.reason)}</li>`).join('')}<li>論壇掃描遇到流量限制時停止，保留既有快照；不更換識別或繞過限制。</li></ul></section><section class="subsection"><h2>原版怪物參考</h2><p class="muted">共 ${db.legacy.length} 筆，與 Artale 分開。僅供版本比對，不能據此判定新地圖抗性。</p><label class="searchbox"><span>⌕</span><input id="legacy-search" type="search" aria-label="搜尋原版怪物" placeholder="輸入原版怪物名稱"></label><div id="legacy-results"></div></section><section class="subsection"><h2>可追溯與可更新</h2><p>資料快照、採集腳本、人工編輯筆記與部署設定都放在 ${ext('https://github.com/rickylin614/artale-wiki','GitHub')}。原始頁面快取與本機檔案清單留在本機，不公開上傳。</p><div class="tags">${ext('./data/manifest.json','來源快照清單')}${ext('./data/forum-audit.json','論壇篩選紀錄')}${ext('https://kafuffu20.com/terms.html','楓情報使用條款')}</div><p class="small muted">非官方玩家整理；Artale、MapleStory 與遊戲素材歸相關權利人所有。本站不提供原站文章或美術資產的完整鏡像。</p></section>`;}
function table(t){return `<div class="table-wrap"><table><thead><tr>${t.headers.map(h=>`<th>${escape(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r=>`<tr>${r.map((v,i)=>`<${i===0?'th':'td'}>${escape(v)}</${i===0?'th':'td'}>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
function showDetail(kind,id){
  let html='';
  if(kind==='monster'){const m=findM(id);if(!m)return unknown();html=renderMonsterDetail(m);}
  if(kind==='item'||kind==='map'){const result=kind==='map'?resolveMap(db.maps,id):null;const row=kind==='item'?db.items.find(x=>x.name===id):result.row;if(result?.kind==='ambiguous'){html=`<h1>請選擇地圖</h1><p>這個名稱對應多筆地圖，請依地區與識別碼選擇。</p><div class="tags">${result.rows.map(m=>`<a class="map-tag" href="#map/${encodeURIComponent(m.id)}">${escape(m.displayName)} · ${escape(m.gameId||m.id)}</a>`).join('')}</div>`;}else{if(!row)return unknown();html=renderRelatedDetail(row,kind,row.monsters.map(findM).filter(Boolean),monsterCard);}}
  if(kind==='skill'){const [jobId,skillId]=id.split('~'),job=db.skills.find(j=>j.id===jobId),skill=job?.skills.find(s=>s.id===skillId);if(!skill)return unknown();const selected=new URLSearchParams(location.hash.split('?')[1]||'').get('level');html=renderSkillDetail(job,skill,selected||1);}
  $('#detail-body').innerHTML=html;document.body.classList.add('detail-open');if(!$('#detail').open)$('#detail').show();$('#detail').scrollTop=0;
}
function unknown(){$('#detail-body').innerHTML='<h1>找不到這筆資料</h1><p>可能尚未收錄或連結已變更。請返回圖鑑搜尋。</p>';if(!$('#detail').open)$('#detail').show();}
function route() {
  const hash = location.hash.slice(1) || 'home';
  const [path, query] = hash.split('?');
  const params = new URLSearchParams(query);
  const [kind, ...parts] = path.split('/');
  routeKind = kind;
  routeId = decodeURIComponent(parts.join('/'));
  const next = ({ monster: 'monsters', item: 'items', map: 'maps', skill: 'skills' })[kind] || kind;
  const page = labels[next] ? next : 'home';
  const detail = ['monster', 'item', 'map', 'skill'].includes(kind);
  if (detail) {
    if (state.page !== page) Object.assign(state, FILTER_DEFAULTS, { page });
    if (kind === 'skill' && !state.job) {
      const job = db.skills.find((j) => j.id === routeId.split('~')[0]);
      state.job = job?.name || '';
      state.family = classGroupFor(state.job, db)?.name || '';
    }
    lastCatalogHash = catalogHash();
  } else {
    Object.assign(state, FILTER_DEFAULTS, { page });
    for (const key of Object.keys(FILTER_DEFAULTS)) {
      if (!params.has(key) || key === 'pageNum') continue;
      state[key] = key === 'showAll' ? params.get(key) === 'true' : params.get(key);
    }
    state.pageNum = Math.max(1, Number(params.get('p')) || 1);
    if (state.job && !classGroupFor(state.job, db)) state.job = '';
    if (state.job) state.family = classGroupFor(state.job, db).name;
    if (!CLASS_GROUPS.some((g) => g.name === state.family)) state.family = '';
    if (state.page === 'skills' && state.family && !state.job) state.job = jobsForFamily(state.family, db)[0]?.name || '';
    if (!['all', 'beginner', 'funded'].includes(state.budget)) state.budget = 'all';
    lastCatalogHash = catalogHash();
  }
  render();
  enhanceSourceSections();
  $('#sidebar').classList.remove('open');
  $('#menu').setAttribute('aria-expanded', 'false');
  document.body.classList.toggle('detail-open', detail);
  $('#sidebar-scrim').hidden = true;
  closeGlobalSearch();
  if (detail) showDetail(kind, routeId);
  else if ($('#detail').open) $('#detail').close();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function closeDetail(){
  document.body.classList.remove('detail-open');$('#detail').close();
  if(['monster','item','map','skill'].includes(routeKind))location.hash=lastCatalogHash||state.page;
}
document.addEventListener('input', (event) => {
  const input = event.target;
  if (input.dataset.filter) {
    state[input.dataset.filter] = input.type === 'checkbox' ? input.checked : input.value;
    state.pageNum = 1;
    if (['min', 'max'].includes(input.dataset.filter)) {
      state.levelBand = 'custom';
      document.querySelectorAll('[data-chip="levelBand"]').forEach((b) => {
        b.classList.remove('is-selected');
        b.setAttribute('aria-pressed', 'false');
      });
    }
    renderResults();
    syncFilterURL();
  }
  if (input.id === 'legacy-search') {
    const q = input.value.trim();
    const rows = q ? db.legacy.filter((m) => m.name.includes(q)).slice(0, 25) : [];
    $('#legacy-results').innerHTML = rows.length ? `<div class="table-wrap"><table><thead><tr><th>原版怪物</th><th>等級</th><th>HP</th><th>EXP</th><th>來源</th></tr></thead><tbody>${rows.map((m) => `<tr><th>${escape(m.name)}</th><td>${m.level}</td><td>${escape(m.hp)}</td><td>${escape(m.exp)}</td><td>${ext(m.source, '原版參考')}</td></tr>`).join('')}</tbody></table></div>` : q ? '<p>原版參考中沒有找到。</p>' : '';
  }
});
document.addEventListener('click', (event) => {
  const levelButton = event.target.closest('[data-skill-level]');
  if (levelButton) { const [jobId,skillId]=$('.skill-detail').dataset.skillKey.split('~'); const job=db.skills.find(j=>j.id===jobId),skill=job?.skills.find(s=>s.id===skillId); if(skill) selectSkillLevel(job,skill,levelButton.dataset.skillLevel,$('#detail')); return; }

  const chip = event.target.closest('[data-chip]');
  if (chip) {
    const key = chip.dataset.chip;
    changeChip(state, key, chip.dataset.value, db);
    if (key === 'sourceTab') {
      $('#source-tabs').remove();
      enhanceSourceSections();
      syncFilterURL();
    } else refreshFilterPanel();
    document.querySelector(`[data-chip="${CSS.escape(key)}"][data-value="${CSS.escape(chip.dataset.value)}"]`)?.focus({ preventScroll: true });
    return;
  }
  const button = event.target.closest('[data-action],[data-budget]');
  if (button?.dataset.budget) {
    state.budget = button.dataset.budget;
    state.pageNum = 1;
    refreshFilterPanel();
  }
  if (button?.dataset.action) {
    const action = button.dataset.action;
    if (action === 'reset') {
      Object.assign(state, FILTER_DEFAULTS);
      refreshFilterPanel();
      return;
    }
    if (action === 'next') state.pageNum++;
    if (action === 'prev') state.pageNum--;
    renderResults();
    syncFilterURL();
    $('#results').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
});
document.addEventListener('submit',e=>{if(e.target.id!=='cost-form')return;e.preventDefault();const d=new FormData(e.target),base=Number(d.get('baseExp'))*6,service=Number(d.get('serviceExp'))*6,bc=Number(d.get('baseCost')),sc=Number(d.get('serviceCost'));const inc=service-base;$('#cost-result').innerHTML=`自行練：<strong>${fmt(base)}</strong> 經驗／時；加服務：<strong>${fmt(service)}</strong> 經驗／時。<br>${inc>0?`每小時多 ${fmt(inc)} 經驗，增加淨支出 ${fmt(sc-bc)} 楓幣；每多 100 萬經驗花費約 <strong>${fmt(Math.round((sc-bc)/inc*1000000))}</strong> 楓幣。`:'在這組實測中，服務沒有增加經驗；請先檢查命中、分經驗與清怪限制。'}`;});
$('#menu').addEventListener('click',()=>{const open=$('#sidebar').classList.toggle('open');$('#menu').setAttribute('aria-expanded',String(open));$('#sidebar-scrim').hidden=!open;});
$('#search-shortcut').addEventListener('click',()=>$('#global-query').focus());
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$('#search-shortcut').click();}});
$('.dialog-close').addEventListener('click',closeDetail);$('#detail').addEventListener('cancel',e=>{e.preventDefault();closeDetail();});$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDetail();}});
window.addEventListener('hashchange',route);
try{const names=['monsters','items','maps','skills','manifest','guides','articles','legacy','forum-audit','name-audit'];const values=await Promise.all(names.map(async n=>{const r=await fetch(`./data/${n}.json`);if(!r.ok)throw Error(n+' '+r.status);return r.json();}));db=Object.fromEntries(names.map((n,i)=>[n==='forum-audit'?'forumAudit':n==='name-audit'?'nameAudit':n,values[i]]));byId=new Map(db.monsters.map(m=>[m.id,m]));initializeSiteControls(db);route();}catch(error){$('#content').innerHTML=`<div class="empty"><h1>資料暫時無法載入</h1><p>請重新整理，或確認目前網址可以連線到資料檔。</p><button class="button" id="retry">重新載入</button></div>`;$('#retry').onclick=()=>location.reload();console.error(error);}

function catalogHash() {
  const params = new URLSearchParams();
  for (const key of Object.keys(FILTER_DEFAULTS)) {
    if (key === 'pageNum') continue;
    if (String(state[key]) !== String(FILTER_DEFAULTS[key]) && state[key] !== '') params.set(key, String(state[key]));
  }
  if (state.pageNum > 1) params.set('p', String(state.pageNum));
  return '#' + state.page + (params.size ? '?' + params.toString() : '');
}

function syncFilterURL() {
  const hash = catalogHash();
  history.replaceState(null, '', hash);
  lastCatalogHash = hash;
}

function refreshFilterPanel() {
  const panel = $('.filter-panel');
  if (panel) panel.outerHTML = filters();
  if ($('#results')) renderResults();
  document.querySelectorAll('[data-budget]').forEach((button) => {
    const active = button.dataset.budget === state.budget;
    button.classList.toggle('selected', active);
    button.setAttribute('aria-pressed', String(active));
  });
  syncFilterURL();
}

function enhanceSourceSections() {
  if (state.page !== 'sources') return;
  const overview = $('.source-overview');
  if (!$('#source-tabs')) overview.insertAdjacentHTML('afterend', `<div id="source-tabs" class="source-tabs">${chipGroup('資料分類', 'sourceTab', [{ value: '', label: '全部資訊' }, { value: 'references', label: '資料來源' }, { value: 'versions', label: '版本與規則' }, { value: 'legacy', label: '原版參考' }], state)}</div>`);
  $('.source-grid').hidden = !['', 'references'].includes(state.sourceTab);
  document.querySelectorAll('#content > .subsection').forEach((section) => {
    const title = section.querySelector('h2')?.textContent || '';
    const category = title.includes('原版怪物') ? 'legacy' : title.includes('可追溯') ? 'references' : 'versions';
    section.hidden = !!state.sourceTab && category !== state.sourceTab;
  });
}
