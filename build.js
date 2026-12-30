'use strict';
// Dependency-free: ship the same page to static hosting and offline players.
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'src',name),'utf8');
const style=['ui','report','mood','rhythm','home','trips','console','play','review','identity','workspace','progress'].map(name=>read(name+'.css')).join('\n');
const code=['base','market','life','traffic','events','special','living','trips','game','scenario','missions','practice','rhythm','city','vehicle','assessment','report','icons','experience','specialUI','homeUI','tripsUI','panels','play','partners','progress','notification','ui'].map(name=>{
 const source=read(name+'.js');new Function(source);return source;
}).join('\n;\n');
// Include the 40th-day demonstration. Compact repeated zero buckets in the save.
const demo=fs.readFileSync(path.join(__dirname,'examples/Review-40.json'),'utf8');
const empty='{"gross":0,"count":0,"minutes":0,"km":0}';
const payload=JSON.stringify(demo.replaceAll(empty,'§0§')).replaceAll('<','\\u003c');
const cases=fs.readFileSync(path.join(__dirname,'examples/Scenarios71.json'),'utf8').replaceAll('<','\\u003c');
const living=fs.readFileSync(path.join(__dirname,'examples/Scenarios72.json'),'utf8').replaceAll('<','\\u003c');
const action=fs.readFileSync(path.join(__dirname,'examples/Scenarios73.json'),'utf8').replaceAll('<','\\u003c');
const page=read('shell.html').replace('/*STYLE*/',()=>style).replace('/*CODE*/',()=>code+';DT.samples73='+action+';DT.samples72='+living+';DT.samples71='+cases+';'+'\n;DT.reviewSave='+payload+".replaceAll('§0§', '"+empty+"');");
fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'dist/index.html'),page);
console.log('DELIVERY TYCOON 0.7.3b / '+Buffer.byteLength(page)+' bytes');

