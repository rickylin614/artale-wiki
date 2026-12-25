const{test,expect}=require('@playwright/test');
test('static data expressions are bounded and reject arbitrary calls',async()=>{
 const{readDataConstant}=await import('../scripts/source-data.mjs');
 const value=readDataConstant('const rows=Array(4).fill(null).map((_,i)=>{if(i===0)return null;let mp=2*i;return {effect:`MP: ${mp}, damage: ${Math.floor(100+i*1.5)}%`};});','rows');
 expect(value.map(v=>v?.effect||null)).toEqual([null,'MP: 2, damage: 101%','MP: 4, damage: 103%','MP: 6, damage: 104%']);
 expect(()=>readDataConstant('const rows=process.exit();','rows')).toThrow();
 expect(()=>readDataConstant('const rows=Array(10000000);','rows')).toThrow();
 expect(()=>readDataConstant('const rows=({}).constructor;','rows')).toThrow();
});
test('official arrays, source tables, missing rows and alternate axes remain distinct',async()=>{
 const{levelFacts,levelCoverage}=await import('../skill-levels.mjs');
 const skill={max:3,levels:[null,'old 1','old 2',null],officialPanels:[{axis:'레벨',from:2,to:3,stats:[{label:'傷害',after:[200,null],afterText:['200%','無'],beforeText:['150%','無']}]},{axis:'鬥氣量',from:1,to:3,stats:[{label:'傷害',afterText:['999%','999%','999%']}]}]};
 expect(levelFacts(skill,1)).toMatchObject({status:'reference',reference:'old 1',fields:[]});
 expect(levelFacts(skill,2)).toMatchObject({status:'official',fields:[{label:'傷害',before:'150%',after:'200%'}]});
 expect(levelFacts(skill,3)).toMatchObject({status:'missing',fields:[],reference:null});expect(levelCoverage(skill)).toEqual({total:3,available:2,official:1,missing:[3]});
});
