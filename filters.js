const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const CLASS_GROUPS = [
  { name: '劍士', icon: '⚔', ids: ['Hero', 'Paladin', 'DarkKnight', 'SoulMaster'], description: '英雄・聖騎士・黑騎士・聖魂劍士' },
  { name: '法師', icon: '✧', ids: ['Bishop', 'ArchMageF/P', 'ArchMageI/L', 'FlameWizard'], description: '主教・火毒・冰雷・烈焰巫師' },
  { name: '弓箭手', icon: '➶', ids: ['Bowmaster', 'Marksman', 'WindBreaker'], description: '箭神・神射手・破風使者' },
  { name: '海盜', icon: '⚓', ids: ['Buccaneer', 'Corsair', 'Striker'], description: '拳霸・槍神・閃雷悍將' },
  { name: '盜賊', icon: '✦', ids: ['Shadower', 'NightLord', 'NightWalker'], description: '暗影神偷・夜使者・暗夜行者' },
  { name: '初心者', icon: '♧', ids: ['Beginner', 'Noblesse'], description: '初心者・貴族的入門技能' },
];

export const LEVEL_BANDS = [
  { value: '', label: '不限等級', min: '', max: '' },
  { value: '1-30', label: '1–30', min: 1, max: 30 },
  { value: '31-70', label: '31–70', min: 31, max: 70 },
  { value: '71-100', label: '71–100', min: 71, max: 100 },
  { value: '101-120', label: '101–120', min: 101, max: 120 },
  { value: '121-150', label: '121–150', min: 121, max: 150 },
  { value: '151+', label: '151 以上', min: 151, max: '' },
];

export const FILTER_DEFAULTS = {
  q: '', region: '', element: '', min: '', max: '', family: '', job: '', tier: '',
  category: '', levelBand: '', sourceStatus: '', mode: '', topic: '', type: '',
  budget: 'all', sourceTab: '', regionGroup: '', showAll: false, pageNum: 1,
};

const MAIN_REGIONS = ['楓之島', '維多利亞', '天空之城', '冰原雪域', '水世界', '玩具城', '地球防衛總部', '童話村', '神木村', '時間神殿', '艾靈森林', '耶雷弗', '納希沙漠', '桃花仙境', '靈藥幻境'];
const TOUR_REGIONS = ['新加坡', '日本', '台北101', '泰國', '新葉城', '黃金海岸', '西門町', '馬來西亞', '馬來西亞西島', '少林寺', '昭和村'];
const COMMON_REGIONS = ['維多利亞', '玩具城', '神木村', '時間神殿', '艾靈森林', '新加坡', '日本', '台北101'];

export function regionGroupFor(region) {
  return MAIN_REGIONS.includes(region) ? 'main' : TOUR_REGIONS.includes(region) ? 'tour' : 'other';
}

export function regionMatches(region, state) {
  return (!state.region || region === state.region) && (!state.regionGroup || regionGroupFor(region) === state.regionGroup);
}

const ITEM_CATEGORIES = [
  ['equipment', '裝備'], ['scrolls', '卷軸'], ['books', '技能書'],
  ['supplies', '補給品'], ['ores', '礦石寶石'], ['other', '素材與其他'],
];

export function itemCategory(item) {
  if (/技能書/.test(item.name)) return 'books';
  if (/卷軸/.test(item.name)) return 'scrolls';
  if (item.category === 'equipment') return 'equipment';
  if (/母礦|礦石|水晶|祖母綠|紫水晶|石榴石|黃晶|朱礦|海藍石|藍寶石|鑽石|青銅|鋰礦|鋼鐵/.test(item.name)) return 'ores';
  if (/藥水|藥丸|藥草|清晨之露|黃昏之露|烤鰻魚|棒冰棒|櫻桃派|拉麵|蘋果|橘子|葡萄汁|白色藥水/.test(item.name)) return 'supplies';
  return item.category || 'other';
}

export const ARTICLE_TOPICS = [
  { value: '', label: '全部主題', pattern: null },
  { value: 'growth', label: '新手養成', pattern: /新手|養成|平民|回鍋/ },
  { value: 'training', label: '練功地圖', pattern: /練功|練等|地圖|任務/ },
  { value: 'skills', label: '職業技能', pattern: /配點|技能|職業|聖魂|閃雷|烈焰|火毒|破風|DPM|索敵/ },
  { value: 'drops', label: '裝備掉落', pattern: /裝備|掉落|打寶|技能書|血量/ },
  { value: 'buffs', label: '祝福增益', pattern: /祝福|BUFF|Buff|buff|會心|祈禱/ },
];

export function articleMatchesTopic(article, topic) {
  const pattern = ARTICLE_TOPICS.find((t) => t.value === topic)?.pattern;
  return !pattern || pattern.test(article.title);
}

export function classGroupFor(job, db) {
  const entry = db.skills.find((j) => j.name === job || j.id === job);
  return CLASS_GROUPS.find((g) => g.ids.includes(entry?.id));
}

export function jobsForFamily(family, db) {
  const group = CLASS_GROUPS.find((g) => g.name === family);
  return group ? group.ids.map((id) => db.skills.find((j) => j.id === id)).filter(Boolean) : [];
}

export function chipGroup(label, key, options, state, extraClass = '') {
  return `<div class="chip-group ${extraClass}" role="group" aria-label="${esc(label)}"><span class="chip-label">${esc(label)}</span><div class="chip-options">${options.map((option) => {
    const value = typeof option === 'string' ? option : option.value;
    const text = typeof option === 'string' ? option : option.label;
    const active = String(state[key]) === String(value);
    return `<button type="button" class="filter-chip ${active ? 'is-selected' : ''}" data-chip="${key}" data-value="${esc(value)}" aria-label="${esc(text)}" aria-pressed="${active}">${option.icon ? `<span class="chip-icon" aria-hidden="true">${option.icon}</span>` : ''}<span>${esc(text)}</span>${option.count !== undefined ? `<span class="chip-count" aria-hidden="true">${option.count}</span>` : ''}${option.royal ? '<span class="chip-royal" aria-hidden="true">皇家</span>' : ''}</button>`;
  }).join('')}</div></div>`;
}

export function buildFilterPanel(db, state, searchInput) {
  let groups = '';
  if (state.page === 'skills' || state.page === 'leveling') {
    const choices = CLASS_GROUPS.map((g) => ({ value: g.name, label: g.name, icon: g.icon, count: jobsForFamily(g.name, db).length }));
    if (state.page === 'leveling') choices.unshift({ value: '', label: '全部職業' });
    groups += chipGroup('職業大分類', 'family', choices, state, 'family-group');
    const jobs = jobsForFamily(state.family, db);
    if (state.page === 'skills') {
      groups += `<div class="job-directory" role="group" aria-label="職業分支">${CLASS_GROUPS.map((group) => {
        const branches = jobsForFamily(group.name, db).map((j) => ({ value: j.name, label: j.name, royal: /SoulMaster|FlameWizard|WindBreaker|Striker|NightWalker/.test(j.id) }));
        return chipGroup(group.name + '職業', 'job', branches, state, `job-group ${state.family === group.name ? 'has-current' : ''}`);
      }).join('')}</div>`;
    } else if (jobs.length) {
      const branches = jobs.map((j) => ({ value: j.name, label: j.name, royal: /SoulMaster|FlameWizard|WindBreaker|Striker|NightWalker/.test(j.id) }));
      if (state.page === 'leveling') branches.unshift({ value: '', label: '整個系列' });
      groups += chipGroup('職業分支', 'job', branches, state, 'job-group');
    }
    if (state.page === 'skills' && state.job) {
      const stages = [...new Set(db.skills.find((j) => j.name === state.job)?.skills.map((s) => s.tier) || [])].sort();
      groups += chipGroup('轉職階段', 'tier', [{ value: '', label: '全部轉職' }, ...stages.map((n) => ({ value: String(n), label: `${n} 轉` }))], state);
      groups += chipGroup('資料版本', 'sourceStatus', [{ value: '', label: '全部技能' }, { value: 'official', label: '官方改版對照' }, { value: 'baseline', label: '基底參考' }], state);
    }
  }

  if (state.page === 'monsters' || state.page === 'maps') {
    const allRegions = [...new Set(db.maps.map((m) => m.region))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
    const regions = state.regionGroup ? allRegions.filter((r) => regionGroupFor(r) === state.regionGroup) : [...new Set([...COMMON_REGIONS.filter((r) => allRegions.includes(r)), ...(state.region ? [state.region] : [])])];
    groups += chipGroup('區域分類', 'regionGroup', [{ value: '', label: '所有區域' }, { value: 'main', label: '主要地區' }, { value: 'tour', label: '世界旅遊' }, { value: 'other', label: '其他區域' }], state);
    groups += chipGroup(state.regionGroup ? '選擇地區' : '常用地區', 'region', [{ value: '', label: state.regionGroup ? '整個分類' : '全部地區' }, ...regions.map((r) => ({ value: r, label: r }))], state, 'region-group');
    groups += chipGroup('怪物等級', 'levelBand', LEVEL_BANDS, state);
  }

  if (state.page === 'monsters') {
    groups += chipGroup('怪物分類', 'category', [{ value: '', label: '全部怪物' }, { value: 'drops', label: '已列掉落' }, { value: 'unknown', label: '抗性未知' }, { value: 'heal', label: '可治癒攻擊' }], state);
    groups += chipGroup('屬性記載', 'element', [{ value: '', label: '不限屬性' }, ...['火弱點', '冰弱點', '雷弱點', '毒弱點', '聖弱點', '火抗性', '冰抗性', '雷抗性', '聖抗性'].map((r) => ({ value: r, label: r }))], state);
    groups += `<div class="filter-refinements"><label>最低等級 <input data-filter="min" type="number" min="0" max="999" placeholder="不限" value="${esc(state.min)}"></label><label>最高等級 <input data-filter="max" type="number" min="0" max="999" placeholder="不限" value="${esc(state.max)}"></label><label class="checkbox"><input type="checkbox" data-filter="showAll" ${state.showAll ? 'checked' : ''}> 包含未列地圖／掉落的來源記錄</label></div>`;
  }

  if (state.page === 'items') {
    const options = [{ value: '', label: '全部道具', count: db.items.length }, ...ITEM_CATEGORIES.map(([value, label]) => ({ value, label, count: db.items.filter((i) => itemCategory(i) === value).length }))];
    groups += chipGroup('道具分類', 'category', options, state);
  }

  if (state.page === 'leveling') {
    groups += chipGroup('練功方式', 'mode', [{ value: '', label: '全部方式' }, ...['單練', '任務', '組隊', '付費服務'].map((v) => ({ value: v, label: v }))], state);
    groups += `<div class="filter-refinements"><label>我的等級 <input data-filter="min" type="number" min="1" max="200" placeholder="1–200" value="${esc(state.min)}"></label><span class="filter-tip">依角色等級，查看適合的路線。</span></div>`;
  }

  if (state.page === 'articles') {
    groups += chipGroup('文章分類', 'type', [{ value: '', label: '全部文章' }, { value: '攻略', label: '攻略' }, { value: '問題', label: '問題與問答' }], state);
    groups += chipGroup('閱讀主題', 'topic', ARTICLE_TOPICS.map((t) => ({ value: t.value, label: t.label })), state);
  }

  const placeholders = {
    monsters: '搜尋怪物、掉落物或地圖，例如：魚屋、日之鏢', items: '搜尋道具，例如：手套攻擊、會心',
    maps: '搜尋地圖或怪物，例如：烏魯、化石龍', skills: '搜尋技能或職業，也可以先點選下方分類',
    leveling: '搜尋路線或玩法，例如：魚屋、中央路', articles: '搜尋攻略主題，例如：祝福、閃雷',
  };
  const search = searchInput(placeholders[state.page]);
  return `<section class="filter-panel ${state.page === 'skills' ? 'skills-filter' : ''}" aria-label="篩選條件"><div class="filter-heading"><span>${state.page === 'skills' ? '選擇你的職業' : '分類與篩選'}</span><button class="reset" data-action="reset">清除條件 ↺</button></div>${state.page === 'skills' ? '' : search}<div class="filter-groups">${groups}</div>${state.page === 'skills' ? search : ''}</section>`;
}

export function changeChip(state, key, value, db) {
  state[key] = value;
  state.pageNum = 1;
  if (key === 'family') {
    const jobs = jobsForFamily(value, db);
    state.job = state.page === 'skills' ? (jobs[0]?.name || '') : '';
    state.tier = '';
    state.sourceStatus = '';
  }
  if (key === 'job') {
    if (value) state.family = classGroupFor(value, db)?.name || '';
    state.tier = '';
    state.sourceStatus = '';
  }
  if (key === 'levelBand') {
    const band = LEVEL_BANDS.find((b) => b.value === value) || LEVEL_BANDS[0];
    state.min = band.min;
    state.max = band.max;
  }
  if (key === 'regionGroup') state.region = '';
}

export function skillLanding() {
  return `<section class="skill-landing"><span class="landing-emblem" aria-hidden="true">✧</span><div class="eyebrow">FIND YOUR CLASS</div><h2>先選擇你的職業大分類</h2><p>從上方點選職業大分類，再選擇職業與轉職階段。<br>初心者與貴族也有獨立的入門技能。</p><div class="selection-steps"><span>① 職業大分類</span><i>→</i><span>② 職業分支</span><i>→</i><span>③ 技能等級</span></div></section>`;
}
