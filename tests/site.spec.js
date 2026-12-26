const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
test('snapshot relationships and official coverage are consistent',async()=>{
 const load=n=>JSON.parse(fs.readFileSync(`data/${n}.json`));const monsters=load('monsters'),ids=new Set(monsters.map(m=>m.id));
 expect(ids.size).toBe(monsters.length);
 for(const name of ['maps','items'])for(const row of load(name))for(const id of row.monsters)expect(ids.has(id)).toBeTruthy();
 const jobs=load('skills');expect(jobs).toHaveLength(19);for(const job of jobs){if(!['Beginner','Noblesse'].includes(job.id)){expect(job.official).toMatch(/^https:\/\/artale.live\//);expect(job.skills.length).toBeGreaterThan(10);}else expect(job.skills).toHaveLength(3);for(const skill of job.skills){expect(skill.max).toBeGreaterThan(0);for(const t of skill.tables)for(const r of t.rows)expect(Array.isArray(r)).toBeTruthy();expect(skill.levelCoverage.total).toBe(skill.max);}}
 for(const a of load('articles')){expect(['攻略','問題']).toContain(a.type);expect(a.updated>='2026-06-28').toBeTruthy();}
 for(const m of monsters)if(!m.resistanceCode)expect(m.resistanceStatus).toBe('unknown');
 expect(load('guides').guides.some(g=>g.id==='funded-fish')).toBeTruthy();
});
test('every skill exposes every level with explicit coverage and no inferred gaps',async({page})=>{
 await page.goto('/#skills?family='+encodeURIComponent('法師')+'&job='+encodeURIComponent('烈焰巫師')+'&tier=1');await page.locator('.skill-card').filter({hasText:'火牢術'}).click();
 await expect(page.getByRole('group',{name:'技能等級'}).getByRole('button')).toHaveCount(20);await expect(page.locator('.skill-level-table tbody tr')).toHaveCount(20);await expect(page.locator('#level-inspector')).toContainText('Lv. 1 效果');
 await expect(page.locator('#level-inspector')).toContainText('基礎攻擊力');await expect(page.locator('#level-inspector .current-value').first()).toHaveText('10');await page.getByRole('button',{name:'Lv. 20',exact:true}).click();await expect(page.locator('#level-inspector .current-value').first()).toHaveText('20');await expect(page.locator('#level-inspector')).toContainText('300秒');
 await page.reload();await expect(page.getByRole('button',{name:'Lv. 20',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.locator('#level-inspector')).toContainText('Lv. 20 效果');
 await page.goto('/#skills?family='+encodeURIComponent('法師')+'&job='+encodeURIComponent('烈焰巫師')+'&tier=2');await page.locator('.skill-card').filter({hasText:'自然力重置'}).click();await page.getByRole('button',{name:'Lv. 2',exact:true}).click();await expect(page.locator('#level-inspector')).toContainText('尚無可確認');await expect(page.locator('.skill-level-table tbody tr')).toHaveCount(20);await expect(page.locator('#level-inspector .current-value')).toHaveCount(0);
 await page.goto('/#skills?family='+encodeURIComponent('初心者')+'&job='+encodeURIComponent('初心者'));await expect(page.locator('.skill-card')).toHaveCount(3);await page.locator('.skill-card').filter({hasText:'嫩寶丟擲術'}).click();await page.getByRole('button',{name:'Lv. 3',exact:true}).click();await expect(page.locator('#level-inspector')).toContainText('傷害: 40');await expect(page.locator('.skill-level-table tbody tr')).toHaveCount(3);
});
test('a selected class lists all its stages without hiding later skills behind pagination',async({page})=>{
 await page.goto('/#skills?family='+encodeURIComponent('劍士')+'&job='+encodeURIComponent('英雄'));await expect(page.locator('.skill-stage')).toHaveCount(4);await expect(page.locator('.pagination')).toHaveCount(0);await expect(page.getByRole('heading',{name:'四轉技能',exact:true})).toBeVisible();
 const data=JSON.parse(fs.readFileSync('data/skills.json'));await expect(page.locator('.skill-card')).toHaveCount(data.find(j=>j.id==='Hero').skills.length);
 await page.setViewportSize({width:360,height:800});await page.locator('.skill-card').first().click();await page.getByRole('group',{name:'技能等級'}).waitFor();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
test('search, reverse links, direct detail and unknown resistances',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/#monsters');await page.getByRole('searchbox').fill('史萊奇');await page.locator('.monster-card').click();await expect(page.locator('dialog h1')).toHaveText('史萊奇');await expect(page.locator('.resistance-matrix .badge')).toHaveText(Array(6).fill('未記載'));
 await page.getByRole('link',{name:/敏捷母礦/}).first().click();await expect(page.locator('dialog h1')).toHaveText('敏捷母礦');await expect(page.locator('dialog .monster-card').first()).toBeVisible();
 await page.getByRole('button',{name:'關閉詳細資料'}).click();await expect(page.locator('dialog')).not.toBeVisible();
 await page.goto('/#map/'+encodeURIComponent('新加坡：烏魯莊園 II'));await expect(page.locator('dialog h1')).toContainText('烏魯莊園');await expect(page.locator('dialog .monster-card')).toHaveCount(2);
 expect(errors).toEqual([]);
});
test('leveling budget, class filter and cost comparison',async({page})=>{
 await page.goto('/#leveling?budget=funded');await expect(page.getByRole('button',{name:/有錢老闆/})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('heading',{name:'有預算：僱人拆魚屋'})).toBeVisible();
 await page.getByRole('group',{name:'職業大分類'}).getByRole('button',{name:'海盜',exact:true}).click();await page.getByRole('group',{name:'職業分支'}).getByRole('button',{name:'閃雷悍將',exact:true}).click();await expect(page.getByRole('heading',{name:'平民閃雷：別把「平民」當裸裝'})).toBeVisible();
 await page.getByRole('button',{name:'用我的數字比較'}).click();await expect(page.locator('#cost-result')).toContainText('500,000');
 await page.locator('[name="serviceExp"]').fill('500000');await page.getByRole('button',{name:'用我的數字比較'}).click();await expect(page.locator('#cost-result')).toContainText('沒有增加經驗');
});
test('skills start with class choice and preserve nested filters after closing details',async({page})=>{
 await page.goto('/#skills');await expect(page.getByRole('heading',{name:'先選擇你的職業大分類'})).toBeVisible();await expect(page.locator('.skill-card')).toHaveCount(0);await expect(page.locator('select')).toHaveCount(0);
 await page.getByRole('group',{name:'職業大分類'}).getByRole('button',{name:'法師',exact:true}).click();await page.getByRole('group',{name:'職業分支'}).getByRole('button',{name:'烈焰巫師',exact:true}).click();await page.getByRole('button',{name:'2 轉',exact:true}).click();
 await expect(page.locator('.skill-card')).toHaveCount(7);await expect(page.locator('.skill-card .eyebrow')).toHaveText(Array(7).fill('烈焰巫師 · 2 轉'));
 await page.locator('.skill-card').filter({hasText:'自然力重置'}).click();await expect(page.locator('dialog h1')).toHaveText('自然力重置');await page.getByRole('button',{name:'關閉詳細資料'}).click();await expect(page.getByRole('button',{name:'法師',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:'烈焰巫師',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:'2 轉',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.reload();await expect(page.locator('.skill-card')).toHaveCount(7);await expect(page.getByRole('button',{name:'2 轉',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'盜賊',exact:true}).click();await expect(page.getByRole('button',{name:'烈焰巫師',exact:true})).toHaveAttribute('aria-pressed','false');await expect(page.getByRole('button',{name:'暗影神偷',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:'全部轉職',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('all professions can be selected directly and game artwork loads',async({page})=>{
 await page.goto('/#skills');await expect(page.getByRole('group',{name:'職業分支',exact:true}).getByRole('button')).toHaveCount(19);
 await page.getByRole('button',{name:'烈焰巫師',exact:true}).click();await expect(page.getByRole('button',{name:'法師',exact:true})).toHaveAttribute('aria-pressed','true');await page.getByRole('button',{name:'1 轉',exact:true}).click();
 const card=page.locator('.skill-card').filter({hasText:'火牢術'});await card.scrollIntoViewIfNeeded();await expect(card.locator('img')).toBeVisible();await expect(card.locator('img')).toHaveJSProperty('complete',true);expect(await card.locator('img').evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
 const nav=await page.locator('#nav .nav-link').first().boundingBox();expect(nav.height).toBeLessThan(60);
 await page.goto('/#monsters?region='+encodeURIComponent('新加坡'));await page.locator('.monster-card').first().waitFor();
});

test('global search supports the keyboard and detail pages keep navigation usable',async({page})=>{
 await page.goto('/');await expect(page.locator('.hero')).toBeVisible();await page.keyboard.press('/');const search=page.getByRole('combobox',{name:'全站搜尋'});await expect(search).toBeFocused();await search.fill('火牢術');await expect(page.getByRole('listbox',{name:'全站搜尋結果'}).getByRole('option').first()).toContainText('火牢術');await search.press('ArrowDown');await search.press('Enter');await expect(page.locator('.skill-profile h1')).toHaveText('火牢術');await expect(page.locator('.skill-level-table tbody tr')).toHaveCount(20);
 await page.locator('#nav').getByRole('link',{name:'怪物與掉落',exact:true}).click();await expect(page.locator('dialog')).not.toBeVisible();await expect(page.locator('.page-head h1')).toHaveText('怪物圖鑑');
 await page.getByRole('button',{name:'切換深色模式'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');await page.reload();await expect(page.getByRole('button',{name:'切換淺色模式'})).toHaveAttribute('aria-pressed','true');await page.getByRole('button',{name:'切換淺色模式'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await page.setViewportSize({width:360,height:800});await search.fill('史萊奇');await expect(page.getByRole('listbox')).toBeVisible();await search.press('Escape');await expect(page.getByRole('listbox')).not.toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
test('all catalog pages offer clickable subcategories with no dropdowns',async({page})=>{
 await page.goto('/#monsters');await page.getByRole('button',{name:'新加坡',exact:true}).click();await page.getByRole('button',{name:'121–150',exact:true}).click();await expect(page.getByRole('button',{name:'新加坡',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.locator('.monster-card').first()).toBeVisible();for(const text of await page.locator('.monster-card .level').allTextContents()){const level=Number(text.replace(/\D/g,''));expect(level).toBeGreaterThanOrEqual(121);expect(level).toBeLessThanOrEqual(150);}
 await page.goto('/#items');await page.getByRole('button',{name:'卷軸',exact:true}).click();for(const title of await page.locator('.item-card h3').allTextContents())expect(title).toContain('卷軸');await page.getByRole('button',{name:'裝備',exact:true}).click();await expect(page.locator('.item-card').first()).toBeVisible();
 await page.goto('/#maps');await page.getByRole('button',{name:'新加坡',exact:true}).click();await expect(page.locator('.item-card .badge').first()).toHaveText('新加坡');await expect(page.getByRole('group',{name:'怪物等級'})).toBeVisible();
 await page.goto('/#articles');await page.getByRole('button',{name:'問題與問答',exact:true}).click();await page.getByRole('button',{name:'祝福增益',exact:true}).click();await expect(page.locator('.article-list>article').first()).toBeVisible();for(const type of await page.locator('.article-list .badge').allTextContents())expect(type).toBe('問題');
 await page.goto('/#sources');await page.getByRole('button',{name:'原版參考',exact:true}).click();await expect(page.getByRole('heading',{name:'原版怪物參考'})).toBeVisible();await expect(page.locator('.source-grid')).not.toBeVisible();
 await expect(page.locator('select')).toHaveCount(0);
});
test('filter chips wrap on small screens, remain operable and respect reduced motion',async({page})=>{
 await page.setViewportSize({width:360,height:800});await page.emulateMedia({reducedMotion:'reduce'});
 for(const hash of ['skills','monsters','items','maps','leveling','articles','sources']){await page.goto('/#'+hash);await expect(page.locator('.page-head h1')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await expect(page.locator('select')).toHaveCount(0);}
 await page.goto('/#skills');await page.getByRole('button',{name:'弓箭手',exact:true}).click();await page.getByRole('button',{name:'破風使者',exact:true}).click();await page.getByRole('button',{name:'3 轉',exact:true}).click();await expect(page.locator('.skill-card').first()).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const duration=await page.getByRole('button',{name:'3 轉',exact:true}).evaluate(el=>getComputedStyle(el).transitionDuration);expect(duration).toBe('0s');
});
test('official skill table, empty state, mobile nav and no overflow',async({page})=>{
 await page.goto('/#skills');await page.getByRole('searchbox').fill('自然力重置');await page.locator('.skill-card').click();await expect(page.locator('dialog h1')).toHaveText('自然力重置');await expect(page.locator('dialog')).toContainText('官方改版');await expect(page.locator('dialog table').first()).toBeVisible();
 await page.goto('/#monsters');await page.getByRole('searchbox').fill('this-monster-does-not-exist');await expect(page.getByRole('heading',{name:'還沒找到這筆資料'})).toBeVisible();await page.getByRole('button',{name:'清除篩選'}).click();await expect(page.locator('.monster-card')).toHaveCount(24);
 await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.getByRole('heading',{level:1})).toContainText('去哪裡練功');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.getByRole('button',{name:'開啟導覽'}).click();await page.locator('#nav').getByRole('link',{name:'怪物與掉落'}).click();await expect(page.locator('#sidebar')).not.toHaveClass(/open/);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
