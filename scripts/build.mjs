import{mkdir,copyFile,cp,readFile,writeFile}from'node:fs/promises';
await mkdir('dist/data',{recursive:true});
await mkdir('dist/scripts',{recursive:true});await copyFile('scripts/map-catalog.mjs','dist/scripts/map-catalog.mjs');
for(const name of ['index.html','styles.css','theme.css','app.js','filters.js','skill-view.js','skill-levels.mjs','illustrations.js','illustrations-data.js','detail-view.js','site-controls.js','favicon.svg','name-quality.mjs'])await copyFile(name,'dist/'+name);
await cp('assets','dist/assets',{recursive:true});
for(const name of ['monsters','items','maps','map-identities','monster-artwork','name-audit','skills','skill-coverage','manifest','guides','articles','legacy','forum-audit'])await copyFile('data/'+name+'.json','dist/data/'+name+'.json');
await writeFile('dist/.nojekyll','');
const m=JSON.parse(await readFile('data/manifest.json','utf8'));console.log('Static artifact ready:',m.stats);
