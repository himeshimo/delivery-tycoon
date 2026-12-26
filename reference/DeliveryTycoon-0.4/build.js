'use strict';
// Dependency-free: ship the same page to static hosting and offline players.
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'src',name),'utf8');
const style=['ui','report','mood','rhythm'].map(name=>read(name+'.css')).join('\n');
const code=['base','market','life','traffic','events','game','scenario','missions','rhythm','city','vehicle','report','icons','experience','panels','ui'].map(name=>{
 const source=read(name+'.js');new Function(source);return source;
}).join('\n;\n');
const page=read('shell.html').replace('/*STYLE*/',()=>style).replace('/*CODE*/',()=>code);
fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'dist/index.html'),page);
console.log('DELIVERY TYCOON 0.4 / '+Buffer.byteLength(page)+' bytes');

