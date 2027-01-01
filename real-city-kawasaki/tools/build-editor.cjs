// Build a standalone, offline board editor and two reusable vector originals.
const fs = require('node:fs'), path = require('node:path');
const {blue,glass,metal} = require('./odakyu-plates.cjs');
const root = path.resolve(__dirname,'..'), folder=path.join(root,'assets','station');
fs.mkdirSync(folder,{recursive:true});
let editor = fs.readFileSync(path.join(__dirname,'plate-editor.html'),'utf8');
for (const [name,art,tag] of [['odBlue',blue(),'EXACT_SVG'],['odBlank',blue({blank:true}),'EMPTY_SVG'],['odGlass',glass()],['odMetal',metal()]]) {
 if(tag){
  if(!/^[\x00-\x7F]+$/.test(art)||!editor.includes(tag))throw new Error('Check embedded vector encoding');
  editor=editor.replace(tag,Buffer.from(art).toString('base64'));
 }
 fs.writeFileSync(path.join(folder,name+'.svg'),art);
}
fs.writeFileSync(path.join(folder,'Odakyu-Editor.html'),editor);
fs.writeFileSync(path.join(root,'../REAL-CITY-0.2.3-Editor.html'),editor);
