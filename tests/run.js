
'use strict';
// Run from the source package after node build.js. Node standard library only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const list=['check','controls','decision','flow','pickup','roads','reroute','sky','spirit','endurance','legacy','scenario','scenes','rhythm','weather4','timing4','motion5','network5','special5','living5','trips5','interface5','home6','tempo6','returnUI6','tempo7','review7','market7','identity71','living72','progress73','reading73','refinement73b'];
const page=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
assert.ok(page.includes('<title>DELIVERY TYCOON 0.7'));
for(const name of fs.readdirSync(path.join(root,'src')).filter(x=>/\.(js|css)$/.test(x))){
 assert.ok(page.includes(fs.readFileSync(path.join(root,'src',name),'utf8')),name+' differs from the build; run node build.js');
}
assert.doesNotMatch(page,/<script\b[^>]+src=|<link\b[^>]+href="https?:|<img\b[^>]+src="https?:/i);
const errors=[];for(const name of list){
 const flags=['scenes','scenario'].includes(name)?['--ui']:[];
 const p=spawnSync(process.execPath,[path.join(__dirname,name+'.js'),...flags],{cwd:root,encoding:'utf8',maxBuffer:4*1024*1024});
 if(p.error)throw p.error;
 if(p.status!==0){console.error('FAIL '+name,p.stdout.slice(-220),p.stderr.slice(0,1700));errors.push(name);continue}
 const msg=p.stdout.trim().split('\n').filter(t=>/^(PASS|Lighting|\d+ passed)/.test(t)).at(-1);
 console.log('PASS   '+name+(msg?'    '+msg.replace(/^PASS\s+/,''):''));
}
if(errors.length)throw Error(errors.join(', '));
console.log(`${list.length} suites passed. Self-contained HTML matches all source modules.`);

