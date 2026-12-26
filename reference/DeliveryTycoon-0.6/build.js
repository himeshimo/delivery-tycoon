'use strict';
// Dependency-free: ship the same page to static hosting and offline players.
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'src',name),'utf8');
const style=['ui','report','mood','rhythm','home','trips','console','play'].map(name=>read(name+'.css')).join('\n');
const code=['base','market','life','traffic','events','special','living','trips','game','scenario','missions','practice','rhythm','city','vehicle','report','icons','experience','specialUI','homeUI','tripsUI','panels','play','ui'].map(name=>{
 const source=read(name+'.js');new Function(source);return source;
}).join('\n;\n');
const page=read('shell.html').replace('/*STYLE*/',()=>style).replace('/*CODE*/',()=>code);
fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'dist/index.html'),page);
console.log('DELIVERY TYCOON 0.6 / '+Buffer.byteLength(page)+' bytes');

