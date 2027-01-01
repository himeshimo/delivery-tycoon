// A .blend can retain a file browser's default Documents folder even when
// the asset has no external textures. Sanitize only our factory scene and
// export an ordinary uncompressed .blend, leaving the source untouched.
'use strict';
const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict');
const [src,dest]=process.argv.slice(2),data=fs.readFileSync(src),parts=[];
const magic=Buffer.from([0x28,0xb5,0x2f,0xfd]);
assert.equal(data.indexOf(magic),0);
for(let i=0;i>=0;){
 const next=data.indexOf(magic,i+4);
 parts.push(z.zstdDecompressSync(data.subarray(i,next>0?next:data.length)));
 i=next;
}
const b=Buffer.concat(parts);
assert(b.subarray(0,7).toString()==='BLENDER'&&b.includes('ENDB')&&b.includes('chair.link'));
let n=0;
for(const hit of b.toString('latin1').matchAll(/[a-z]:[\\/]Users[\\/][^\x00]+[\\/]Documents(?=\x00)/ig)){
 const i=hit.index;
 assert(b.subarray(i-150,i).includes('Save As Blender File'),'unexpected path field');
 b.fill(0,i,i+hit[0].length);b.write('//',i);n++
}
assert(!/[a-z]:[\\/]|\/Users\/|\/home\/|[a-z0-9_.+-]+@[a-z0-9_.-]+[.][a-z]+|file:\/\/\//i.test(b.toString('latin1')));
assert(!/[a-z]:[\\/]|\/Users\/|\/home\//i.test(b.toString('utf16le')));
fs.writeFileSync(dest,b,{flag:'wx'});
console.log(n,'file-browser locations removed;',b.length,'bytes');
