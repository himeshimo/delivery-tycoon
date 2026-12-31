// Online loader for the original 0.1.6 assembly order. No game logic changed.
(async()=>{
 const base='src/';
 const read=async p=>{const r=await fetch(base+p);if(!r.ok)throw new Error(p+' HTTP '+r.status);return r};
 const txt=p=>read(p).then(r=>r.text());
 const b64=async p=>{const a=new Uint8Array(await (await read(p)).arrayBuffer());let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return btoa(s)};
 const run=code=>{const s=document.createElement('script');s.textContent=code;document.body.appendChild(s)};
 const data=["osm","gsi","dem","soil","banks","art","use","shops","infra","hosts"], js=["contact","surfaces","objects","geometry","junction","traffic14","avenue15","street16","terrain","fleet","world","rail011","bridges15","sites15","districts","stations011","clearance","streets","hokuei","front16","facades14","urban","detail","retail14","stores","obihiro","concourse15","airport","cabin","vendor/addons160","engine16/light","engine16/post","engine16/main","engine16/loading","view","finder","station16/wickets","station16/audio","station16/led","station16/passage","station16/hall","ui"];
 const status=document.getElementById('loadtext');
 const files=['vendor/LICENSE-three.txt','vendor/three.min.js',...data.map(n=>n+'.json'),...js.map(n=>n+'.js')];
 const binaries=['fleet/cars.bin','fleet/cars.jpg','fleet/cars-look.jpg','fleet/cars-shade.jpg','materials15/concrete.jpg','materials15/concrete-normal.jpg','materials15/ballast.jpg','materials15/ballast-normal.jpg'];
 status.textContent='公開版の地図と車両データを読み込んでいます…';
 const [texts,bytes]=await Promise.all([Promise.all(files.map(txt)),Promise.all(binaries.map(b64))]);
 run('/*\n'+texts[0]+'\n*/\n'+texts[1]);
 data.forEach((n,i)=>run('const '+n.toUpperCase()+'='+texts[i+2].replace(/^\uFEFF/,'')+';'));
 run('const FLEET_DATA='+JSON.stringify({body:bytes[0],maps:bytes.slice(1,4)})+';');
 run('const STONE15='+JSON.stringify(bytes.slice(4))+';');
 js.forEach((n,i)=>run(texts[i+2+data.length].replace(/^\uFEFF/,'')));
})().catch(error=>{console.error(error);const el=document.getElementById('loadtext');if(el)el.textContent='読み込みに失敗しました。ページを再読み込みしてください。 '+error.message;});