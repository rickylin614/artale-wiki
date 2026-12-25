const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
test('snapshot relationships and official coverage are consistent',async()=>{
 const load=n=>JSON.parse(fs.readFileSync(`data/${n}.json`));const monsters=load('monsters'),ids=new Set(monsters.map(m=>m.id));
 expect(ids.size).toBe(monsters.length);
 for(const name of ['maps','items'])for(const row of load(name))for(const id of row.monsters)expect(ids.has(id)).toBeTruthy();
 const jobs=load('skills');expect(jobs).toHaveLength(17);for(const job of jobs){expect(job.official).toMatch(/^https:\/\/artale.live\//);expect(job.skills.length).toBeGreaterThan(10);for(const skill of job.skills){expect(skill.max).toBeGreaterThan(0);for(const t of skill.tables)for(const r of t.rows)expect(Array.isArray(r)).toBeTruthy();}}
 for(const a of load('articles')){expect(['攻略','問題']).toContain(a.type);expect(a.updated>='2026-06-28').toBeTruthy();}
 for(const m of monsters)if(!m.resistanceCode)expect(m.resistanceStatus).toBe('unknown');
 expect(load('guides').guides.some(g=>g.id==='funded-fish')).toBeTruthy();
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
 await page.locator('[data-filter="job"]').selectOption({label:'閃雷悍將'});await expect(page.getByRole('heading',{name:'平民閃雷：別把「平民」當裸裝'})).toBeVisible();
 await page.getByRole('button',{name:'用我的數字比較'}).click();await expect(page.locator('#cost-result')).toContainText('500,000');
 await page.locator('[name="serviceExp"]').fill('500000');await page.getByRole('button',{name:'用我的數字比較'}).click();await expect(page.locator('#cost-result')).toContainText('沒有增加經驗');
});
test('official skill table, empty state, mobile nav and no overflow',async({page})=>{
 await page.goto('/#skills');await page.getByRole('searchbox').fill('自然力重置');await page.locator('.skill-card').click();await expect(page.locator('dialog h1')).toHaveText('自然力重置');await expect(page.locator('dialog')).toContainText('官方改版');await expect(page.locator('dialog table').first()).toBeVisible();
 await page.goto('/#monsters');await page.getByRole('searchbox').fill('this-monster-does-not-exist');await expect(page.getByRole('heading',{name:'還沒找到這筆資料'})).toBeVisible();await page.getByRole('button',{name:'清除篩選'}).click();await expect(page.locator('.monster-card')).toHaveCount(24);
 await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.getByRole('heading',{level:1})).toContainText('去哪裡練功');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.getByRole('button',{name:'開啟導覽'}).click();await page.locator('#nav').getByRole('link',{name:'怪物與掉落'}).click();await expect(page.locator('#sidebar')).not.toHaveClass(/open/);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
