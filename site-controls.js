import {artwork} from './illustrations.js';
import {displayName} from './name-quality.mjs';
const $=s=>document.querySelector(s);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function closeGlobalSearch(){
  $('#global-results').hidden=true;$('#global-query').setAttribute('aria-expanded','false');$('#global-query').removeAttribute('aria-activedescendant');
}
export function initializeSiteControls(db){
  const input=$('#global-query'),results=$('#global-results'),toggle=$('#theme-toggle');let active=-1;
  const skills=db.skills.flatMap(j=>j.skills.map(s=>({...s,job:j.name,jobId:j.id})));
  function search(){
    const q=input.value.trim().toLocaleLowerCase();active=-1;input.removeAttribute('aria-activedescendant');
    if(!q){closeGlobalSearch();return;}
    const matches=s=>s.toLocaleLowerCase().includes(q),rows=[];
    for(const m of db.monsters.filter(m=>matches(m.name)).slice(0,3))rows.push({href:'#monster/'+m.id,title:displayName(m),type:'怪物 · Lv.'+m.level,art:artwork('monster',m,'mini-avatar')});
    for(const s of skills.filter(s=>matches(s.name+' '+s.job)).slice(0,4))rows.push({href:'#skill/'+encodeURIComponent(s.jobId+'~'+s.id),title:s.name,type:s.job,art:artwork('skill',s,'mini-avatar')});
    for(const m of db.maps.filter(m=>matches([m.name,m.id,m.gameId,...(m.aliases||[])].join(' '))).slice(0,2))rows.push({href:'#map/'+encodeURIComponent(m.id),title:m.displayName,type:'地圖',art:''});
    for(const i of db.items.filter(i=>matches(i.name)).slice(0,2))rows.push({href:'#item/'+encodeURIComponent(i.name),title:i.name,type:'道具',art:artwork('item',i,'mini-avatar')});
    results.innerHTML=rows.length?rows.map((r,i)=>`<a class="global-result" id="global-option-${i}" role="option" aria-selected="false" href="${esc(r.href)}">${r.art}<span>${esc(r.title)}</span><small>${esc(r.type)}</small></a>`).join(''):'<div class="global-empty" role="status">找不到相關資料，試試其他名稱。</div>';
    results.hidden=false;input.setAttribute('aria-expanded','true');
  }
  input.addEventListener('input',search);input.addEventListener('focus',()=>{if(input.value.trim())search();});
  input.addEventListener('keydown',event=>{
    const options=[...results.querySelectorAll('[role=option]')];
    if(event.key==='Escape'){closeGlobalSearch();event.stopPropagation();return;}
    if(results.hidden)return;
    if(['ArrowDown','ArrowUp'].includes(event.key)&&options.length){event.preventDefault();active=(active+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;options.forEach((option,i)=>option.setAttribute('aria-selected',String(i===active)));input.setAttribute('aria-activedescendant',options[active].id);options[active].scrollIntoView({block:'nearest'});}
    if(event.key==='Enter'&&options.length){event.preventDefault();options[Math.max(0,active)].click();}
  });
  results.addEventListener('click',event=>{if(event.target.closest('a')){input.value='';closeGlobalSearch();input.blur();}});
  document.addEventListener('click',event=>{if(!event.target.closest('.global-search-wrap'))closeGlobalSearch();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.defaultPrevented&&$('#detail').open&&results.hidden){$('.dialog-close').click();}});
  $('#sidebar-scrim').addEventListener('click',()=>{$('#sidebar').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');$('#sidebar-scrim').hidden=true;});
  function setTheme(dark){document.documentElement.dataset.theme=dark?'dark':'light';toggle.setAttribute('aria-pressed',String(dark));toggle.setAttribute('aria-label',dark?'切換淺色模式':'切換深色模式');toggle.textContent=dark?'☀':'☾';}
  try{setTheme(localStorage.getItem('artale-theme')==='dark');}catch{setTheme(false);}
  toggle.addEventListener('click',()=>{const dark=document.documentElement.dataset.theme!=='dark';setTheme(dark);try{localStorage.setItem('artale-theme',dark?'dark':'light');}catch{}});
  document.addEventListener('error',event=>{const image=event.target;if(image.tagName==='IMG'&&image.parentElement?.classList.contains('art-frame')){image.hidden=true;image.parentElement.classList.remove('has-art');}},true);
}
