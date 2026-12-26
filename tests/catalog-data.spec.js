const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const load=name=>JSON.parse(fs.readFileSync(`data/${name}.json`));

test('name review distinguishes damaged text, placeholders and legitimate abbreviations',async()=>{
 const {nameQuality,displayName}=await import('../name-quality.mjs');
 for(const name of ['CD盒','搞怪CD','火獨眼獸 GL','野狼(pvp)','烏魯莊園 II','毒術大師 III','字母怪A'])expect(nameQuality(name)).toBe('reviewed');
 expect(nameQuality('損壞\uFFFD名稱')).toBe('encoding');expect(nameQuality('abc]')).toBe('placeholder');expect(nameQuality('Mirror Ghost')).toBe('untranslated');
 const audit=load('name-audit');expect(audit.totalNames).toBe(5805);expect(audit.counts.encoding||0).toBe(0);expect(audit.counts.placeholder).toBe(4);
 const record={name:'aaa',id:'9400509'};expect(displayName(record)).toBe('名稱待確認 · 9400509');expect(record.name).toBe('aaa');
});

test('name audit is visible and uncertain names keep their source and image',async({page})=>{
 await page.goto('/#sources');await expect(page.locator('#name-audit')).toContainText('5,805');await page.locator('#name-audit summary').click();await expect(page.locator('#name-audit tbody tr')).toHaveCount(41);
 await page.locator('#name-audit').getByRole('link',{name:'aaa',exact:true}).click();await expect(page.locator('dialog h1')).toHaveText('名稱待確認 · 9400509');await expect(page.locator('dialog')).toContainText('來源原名：aaa');await expect(page.locator('dialog .profile-art img')).toBeVisible();
 await page.goto('/#monsters?q=aaa&showAll=true');await expect(page.locator('.monster-card h3').first()).toContainText('名稱待確認');await expect(page.locator('.monster-card .name-quality').first()).toContainText('來源名稱待確認');
});

test('monster artwork files are valid, complete against the manifest and name-based for reused IDs',async()=>{
 const monsters=load('monsters'),art=load('monster-artwork');let available=0;
 for(const m of monsters){
  const image=art.records[m.id];expect(m.image||null).toEqual(image||null);if(!image){expect(m.name).toMatch(/^字母怪[A-Z]$/);continue;}
  available++;const bytes=fs.readFileSync(image.src);expect(bytes.length).toBe(image.bytes);
  const png=bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a';expect(png||/^GIF8[79]a$/.test(bytes.toString('ascii',0,6))).toBeTruthy();expect(image.width).toBeGreaterThan(0);expect(image.height).toBeGreaterThan(0);
  if(image.status==='original-source')expect(image.source).toBe('https://a2983456456.github.io/artale-drop/image/'+encodeURIComponent(m.name)+'.png');
 }
 expect(available).toBe(art.counts.available);expect(monsters.length-available).toBe(art.counts.missing);
 const variants=monsters.filter(m=>m.sourceId==='8140101');expect(new Set(variants.map(m=>m.image.source)).size).toBe(3);
});

test('map IDs preserve separate namesakes and every monster points to the correct map record',async()=>{
 const {resolveMap,buildMapCatalog}=await import('../scripts/map-catalog.mjs');
 const maps=load('maps'),byId=new Map(maps.map(m=>[m.id,m]));expect(byId.size).toBe(maps.length);
 for(const m of load('monsters'))for(const [index,id] of m.mapIds.entries()){expect(byId.get(id).monsters).toContain(m.id);expect(byId.get(id).displayName).toBe(m.maps[index]);}
 expect(maps.some(m=>/隱藏|隱密|hidden|히든/i.test(m.region))).toBeFalsy();
 const library=resolveMap(maps,'鬧鬼宅邸：圖書館'),other=resolveMap(maps,'隱藏地圖：圖書館');expect(library.kind).toBe('found');expect(other.kind).toBe('found');expect(library.row.id).not.toBe(other.row.id);
 expect(resolveMap(maps,'隱藏地圖：青蛇濕地').row.name).toBe('維多利亞：青蛇濕地');
 const fixture=buildMapCatalog([{id:'one',name:'怪物1'},{id:'two',name:'怪物2'}],{'怪物1':{'甲：圖書館':0,'隱藏地圖：圖書館':0},'怪物2':{'乙：圖書館':0}},{'甲：圖書館':{id:'map-a',region:'甲',shortName:'圖書館'},'隱藏地圖：圖書館':{id:'map-a',region:'甲',shortName:'圖書館'},'乙：圖書館':{id:'map-b',region:'乙',shortName:'圖書館'}});
 expect(fixture.maps).toHaveLength(2);expect(fixture.monsters[0].mapIds).toEqual(['map-a']);
 expect(resolveMap([{id:'a',name:'同名'},{id:'b',name:'同名'}],'同名').kind).toBe('ambiguous');
});

test('real monster images load including GIFs and map routes use stable IDs',async({page})=>{
 const monsters=load('monsters');
 for(const name of ['暗黑半人馬','仙人娃娃','巨大深山人蔘','魔法音響']){
  const monster=monsters.find(m=>m.name===name);await page.goto('/#monster/'+monster.id);const img=page.locator('dialog .profile-art img');await expect(img).toBeVisible();await expect.poll(()=>img.evaluate(i=>i.naturalWidth)).toBeGreaterThan(0);
 }
 await page.goto('/#monster/'+monsters.find(m=>m.name==='字母怪A').id);await expect(page.locator('dialog .profile-art')).toContainText('原站缺圖');
 await page.goto('/#map/'+encodeURIComponent('隱藏地圖：青蛇濕地'));await expect(page.locator('dialog h1')).toHaveText('維多利亞：青蛇濕地');await expect(page.locator('dialog')).toContainText('107000001');
 await page.goto('/#maps?q='+encodeURIComponent('青蛇濕地'));await expect(page.locator('.item-card')).toHaveCount(1);await expect(page.locator('.item-card')).toHaveAttribute('href','#map/map-107000001');await page.locator('.item-card').click();await expect(page.locator('dialog h1')).toHaveText('維多利亞：青蛇濕地');
 await page.setViewportSize({width:360,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
