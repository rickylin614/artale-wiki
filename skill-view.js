import {artwork} from './illustrations.js';
import { levelFacts, levelCoverage } from './skill-levels.mjs';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const statusText = { official: '官方逐級', reference: '來源參考', missing: '待確認' };
const statusBadge = (status) => `<span class="badge ${status === 'official' ? 'green' : 'amber'}">${statusText[status]}</span>`;

function fieldsList(fields) {
  return `<ul class="level-effects">${fields.map((field) => `<li><span>${esc(field.label)}</span><strong>${esc(field.after)}</strong></li>`).join('')}</ul>`;
}

export function levelInspector(skill, level) {
  const facts = levelFacts(skill, level);
  const content = facts.fields.length ? `<div class="table-wrap"><table><thead><tr><th>項目</th><th>調整前</th><th>目前官方值</th></tr></thead><tbody>${facts.fields.map((field) => `<tr><th>${esc(field.label)}</th><td>${esc(field.before)}</td><td class="current-value">${esc(field.after)}</td></tr>`).join('')}</tbody></table></div>` : facts.reference ? `<div class="reference-effect">${esc(facts.reference)}</div>` : '<div class="level-missing">這個等級尚無可確認的逐級數值。下方保留來源已公開的改版資訊。</div>';
  const note = facts.status === 'official' ? '這些項目直接來自官方逐級陣列；其他未列項目不推定為相同或零。' : facts.status === 'reference' ? '這一級使用既有來源的參考表，尚未以當前遊戲逐項核對。' : '不使用滿等數值或區間推算這一級的效果。';
  return `<div class="inspector-heading"><h3>Lv. ${facts.level} 效果</h3>${statusBadge(facts.status)}</div>${content}<p class="level-provenance">${note}</p>${facts.fields.length && facts.reference ? `<details class="level-reference"><summary>其他來源參考值（尚未逐項核對）</summary><p>${esc(facts.reference)}</p></details>` : ''}`;
}

function allLevelRows(skill, selected) {
  return Array.from({ length: skill.max }, (_, i) => {
    const facts = levelFacts(skill, i + 1);
    const content = facts.fields.length ? fieldsList(facts.fields) : facts.reference ? `<p class="row-reference">${esc(facts.reference)}</p>` : '<span class="unknown-level">逐級數值待確認</span>';
    return `<tr data-level-row="${i + 1}" class="${selected === i + 1 ? 'is-current' : ''}"><th><button type="button" data-skill-level="${i + 1}" aria-label="查看 Lv. ${i + 1}">${i + 1}</button></th><td>${content}</td><td>${statusBadge(facts.status)}</td></tr>`;
  }).join('');
}

function changeTable(table) {
  return `<div class="table-wrap"><table><thead><tr>${table.headers.map((header) => `<th>${esc(header)}</th>`).join('')}</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((value, i) => `<${i ? 'td' : 'th'}>${esc(value)}</${i ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function renderSkillCard(skill){
  const coverage=levelCoverage(skill),facts=levelFacts(skill,skill.max);
  const summary=facts.fields.length?facts.fields.slice(0,2).map(f=>f.label+' '+f.after).join(' · '):facts.reference||'逐級數值待確認';
  const status=skill.status==='official'?'官方對照':skill.status==='patch-source'?'技改來源':'基底參考';
  return `<a class="skill-card" href="#skill/${encodeURIComponent(skill.jobId+'~'+skill.id)}">${artwork('skill',skill,'skill-icon')}<div class="skill-card-copy"><h3>${esc(skill.name)}</h3><span class="eyebrow">${esc(skill.job)} · ${skill.tier===0?'初心技術':skill.tier+' 轉'}</span><span class="skill-level-range">Lv.1–${skill.max} · ${coverage.available}/${coverage.total} 級有數值</span><p class="skill-max-summary">${esc(summary)}</p></div><span class="badge ${skill.status==='official'?'green':'amber'}">${status}</span></a>`;
}

export function renderSkillDetail(job,skill,selected=1){
  const coverage=levelCoverage(skill),level=Math.min(skill.max,Math.max(1,Number(selected)||1));
  const prerequisites=Object.entries(skill.pre||{}).map(([name,n])=>`${esc(job.skills.find(s=>s.id===name||s.gameId===name)?.name||name)} ${n} 級`).join('、');
  const reference='https://jonesgoober8433-lab.github.io/boa19950303-artale/index.html';
  const conditions=(skill.officialPanels||[]).filter(p=>!['레벨','level','等級'].includes(p.axis));
  const profile=`<section class="skill-profile">${artwork('skill',skill,'profile-art')}<div class="skill-profile-copy"><div class="eyebrow">ARTALE 阿泰爾 · 職業技能</div><h1>${esc(skill.name)}</h1><p>${esc(job.name)} · ${skill.tier===0?'初心技術':skill.tier+' 轉技能'}</p></div></section>`;
  const meta=`<section class="skill-meta-panel"><div class="skill-meta-grid"><div><span>最高等級</span><strong>Lv. ${skill.max}</strong></div><div><span>職業</span><strong>${esc(job.name)}</strong></div><div><span>有數值的等級</span><strong>${coverage.available} / ${coverage.total}</strong></div><div><span>官方逐級覆蓋</span><strong>${coverage.official} 級</strong></div></div><div class="prerequisite-line"><span>前置條件</span>${prerequisites||'來源未提供，請對照遊戲技能說明。'}</div></section>`;
  const picker=`<section class="skill-level-picker"><div class="section-title"><h2>選擇技能等級</h2><span>Lv.1–${skill.max}</span></div><div class="level-buttons" role="group" aria-label="技能等級">${Array.from({length:skill.max},(_,i)=>`<button type="button" class="filter-chip ${level===i+1?'is-selected':''}" data-skill-level="${i+1}" aria-label="Lv. ${i+1}" aria-pressed="${level===i+1}">${i+1}</button>`).join('')}</div></section>`;
  const inspector=`<section id="level-inspector" class="level-inspector" aria-live="polite">${levelInspector(skill,level)}</section>`;
  const all=`<section class="all-skill-levels"><div class="section-title"><h2>每個等級的效果</h2><span>${skill.max} 個等級</span></div><p class="level-table-note">官方逐級值、來源參考與待確認項目分別標示。</p><div class="table-wrap skill-level-table"><table><thead><tr><th>等級</th><th>效果</th><th>依據</th></tr></thead><tbody>${allLevelRows(skill,level)}</tbody></table></div></section>`;
  const conditional=conditions.map(panel=>`<section class="skill-condition"><h2>${esc(panel.title||panel.axis)}</h2><p class="level-provenance">這張表依「${esc(panel.axis)}」變動，並非技能等級。</p><div class="table-wrap"><table><thead><tr><th>${esc(panel.axis)}</th>${panel.stats.map(s=>`<th>${esc(s.label)}</th>`).join('')}</tr></thead><tbody>${Array.from({length:panel.to-panel.from+1},(_,i)=>`<tr><th>${panel.from+i}</th>${panel.stats.map(s=>`<td>${esc(s.afterText?.[i]??s.after?.[i]??'未記載')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`).join('');
  const tables=skill.tables?.length?`<details class="official-change-tables"><summary>官方改版補充表</summary><p class="level-provenance">表頭若列特定等級或數值區間，僅適用於該條件。</p>${skill.tables.map(changeTable).join('')}</details>`:'';
  const sources=`<section class="skill-detail-sources"><h2>資料來源</h2><div>${job.official?link(job.official,'Artale 官方職業調整'):''}${link(reference,'阿泰爾工具箱逐級參考')}${link('https://kafuffu20.com/artale/skills/','楓情報技能參考')}</div><p>參考值尚未以當前遊戲逐項核對；未列出的效果不推定為零。</p></section>`;
  return `<div class="skill-detail" data-skill-key="${esc(job.id+'~'+skill.id)}">${profile}${meta}${picker}${inspector}${all}${conditional}${tables}${sources}</div>`;
}

export function selectSkillLevel(job, skill, level, dialog) {
  const selected = Math.min(skill.max, Math.max(1, Number(level) || 1));
  dialog.querySelector('#level-inspector').innerHTML = levelInspector(skill, selected);
  dialog.querySelectorAll('.level-buttons [data-skill-level]').forEach((button) => {
    const current = Number(button.dataset.skillLevel) === selected;
    button.classList.toggle('is-selected', current);
    button.setAttribute('aria-pressed', String(current));
  });
  dialog.querySelectorAll('[data-level-row]').forEach((row) => row.classList.toggle('is-current', Number(row.dataset.levelRow) === selected));
  const hash = location.hash.split('?')[0];
  history.replaceState(null, '', hash + (selected === 1 ? '' : '?level=' + selected));
}
