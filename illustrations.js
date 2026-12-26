import catalog from './illustrations-data.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function artwork(kind,record,className=''){
  let src;
  if(kind==='skill')src=catalog.skills[record.gameId||record.id]||catalog.skillNames[record.name];
  if(kind==='monster')src=catalog.monsters[String(record.sourceId||record.id).replace(/^0+/,'')]||catalog.monsterNames[record.name];
  if(kind==='item')src=catalog.items[record.name];
  const fallback=kind==='skill'?'✧':kind==='item'?'◇':(record.name||'?').slice(0,1);
  return `<span class="art-frame ${esc(className)} ${src?'has-art':''}">${src?`<img src="${esc(src)}" alt="" width="48" height="48" loading="lazy" decoding="async">`:''}<span class="art-fallback" aria-hidden="true">${esc(fallback)}</span></span>`;
}
