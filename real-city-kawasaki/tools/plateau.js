/* Independent PLATEAU CityGML subset converter. Browser or Node.js 22+. */
'use strict';
const Plateau=(()=>{
const origin=[139.5685,35.6160], scale=[90596,110950], extent=1024;
const meshes=['53393424','53393425','53393426','53393434','53393435','53393436','53393444','53393445','53393446','53393454','53393455','53393456'];
const base='https://api.plateauview.mlit.go.jp/datacatalog/citygml/';
const catalog=base+'r:139.5571,35.6067,139.5799,35.6253?types=bldg';
const urls=[catalog,base+'m:'+meshes.join(',')+'?types=bldg',base+'14130?types=bldg'];
const simple=(s,tag)=>s.match(new RegExp('<(?:[\\w.-]+:)?'+tag+'\\b[^>]*>([^<>]*)<\\/'))?.[1].trim()||null;
const blocks=(s,tag)=>s.match(new RegExp('<(?:[\\w.-]+:)?'+tag+'\\b[^>]*>[\\s\\S]*?<\\/(?:[\\w.-]+:)?'+tag+'\\s*>','g'))||[];
function coords(s){
  const a=simple(s,'posList');
  if(!a)return null;
  const v=a.split(/\s+/).map(Number), dim=Number(s.match(/srsDimension=["']([23])["']/)?.[1]||3);
  if(!v.length||v.length%dim||!v.every(Number.isFinite))return null;
  const xy=[];let lo=Infinity,hi=-Infinity,area=0;
  for(let i=0;i<v.length;i+=dim){
    const x=Math.round((v[i+1]-origin[0])*scale[0]*10)/10,y=Math.round((v[i]-origin[1])*scale[1]*10)/10;
    if(Math.max(Math.abs(x),Math.abs(y))>100000)return null;
    if(dim===3){lo=Math.min(lo,v[i+2]);hi=Math.max(hi,v[i+2])}
    if(x!==xy.at(-2)||y!==xy.at(-1))xy.push(x,y);
  }
  if(xy[0]===xy.at(-2)&&xy[1]===xy.at(-1))xy.length-=2;
  for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2)area+=xy[j]*xy[i+1]-xy[j+1]*xy[i];
  return {xy,lo,hi,area:Math.abs(area/2)};
}
function parseBuilding(s,c){
  c.scanned++;
  const solid=blocks(s,'lod1Solid')[0];
  let floor=null,lo=Infinity,hi=-Infinity;
  if(solid)for(const surface of blocks(solid,'exterior')){
    const ring=coords(surface);
    if(!ring)continue;
    lo=Math.min(lo,ring.lo);hi=Math.max(hi,ring.hi);
    if(ring.area>0.2&&ring.hi-ring.lo<0.25&&(!floor||ring.lo<floor.lo))floor=ring;
  }
  let footprint=floor;
  if(!footprint){
    for(const tag of ['lod0FootPrint','lod0RoofEdge']){
      const part=blocks(s,tag)[0];
      if(part)footprint=coords(part);
      if(footprint?.area>0.2)break;
    }
  }
  if(!footprint||footprint.area<0.2){c.noRing++;return null}
  const {xy}=footprint;
  let x=0,y=0;
  for(let i=0;i<xy.length;i+=2){x+=xy[i];y+=xy[i+1]}
  if(Math.max(Math.abs(x),Math.abs(y))*2/xy.length>extent){c.outside++;return null}
  const height=Number(simple(s,'measuredHeight'));
  const known=h=>Number.isFinite(h)&&h>0&&h<500;
  let h=null;
  if(known(height)){h=height;c.measured++}
  else if(known(hi-lo)){h=hi-lo;c.lod1Delta++}else c.noHeight++;
  const usage=simple(s,'usage');
  if(!usage)c.noUsage++;
  if(floor)c.lod1++;else c.lod0++;
  return [h===null?null:Math.round(h*100)/100,xy,usage];
}
async function convert(stream,buildings,counts){
  // Read one complete bldg:Building at a time, never instantiate an XML DOM or resolve external entities.
  const reader=stream.getReader(), decode=new TextDecoder();let piece='',size=0;
  const re=/<(?:[\w.-]+:)?Building\b[^>]*>[\s\S]*?<\/(?:[\w.-]+:)?Building\s*>/g;
  try{
    for(;;){
      const {value,done}=await reader.read();
      size+=value?.length||0;piece+=decode.decode(value,{stream:!done});
      let last=0,m;re.lastIndex=0;
      while((m=re.exec(piece))){
        const b=parseBuilding(m[0],counts);if(b)buildings.push(b);
        last=re.lastIndex;
      }
      piece=piece.slice(last);
      if(piece.length>16000000)throw new Error('CityGML 建築物の要素を読み取れません。');
      if(done)break;
    }
  }finally{reader.releaseLock()}
  if(!counts.scanned)throw new Error('建築物のデータがありません。');
  return size;
}
function findFiles(response){
  const found=new Map();
  function scan(s){
    if(!s||typeof s!=='object')return;
    if(s.files&&s.files.bldg){
      if(!['14130','14135'].includes(String(s.cityCode))&&!/川崎市/.test(s.cityName||''))return;
      for(const item of s.files.bldg){
        const code=String(item.code||item.url?.match(/(\d{8,10})_bldg/)?.[1]||'');
        if(!meshes.some(m=>code.startsWith(m)||m.startsWith(code))||code.length<6||!item.url)continue;
        const url=new URL(item.url);
        if(url.protocol!=='https:'||!/(^|\.)(plateau\.reearth\.io|mlit\.go\.jp|reearth\.io)$/.test(url.hostname))continue;
        const file={code,url:item.url,cityCode:s.cityCode,year:s.year,spec:s.spec,maxLod:item.maxLod,fileSize:item.fileSize};
        const old=found.get(code);
        if(!old||+file.year>+old.year||(+file.year===+old.year&&parseFloat(file.spec)>parseFloat(old.spec)))found.set(code,file);
      }
    }else for(const child of Object.values(s))scan(child);
  }
  scan(response);
  return [...found.values()].sort((a,b)=>a.code.localeCompare(b.code));
}
async function get(url,ms=180000){
  const r=await fetch(url,{signal:AbortSignal.timeout(ms),credentials:'omit'});
  if(!r.ok)throw new Error('HTTP '+r.status+' '+new URL(url).hostname);
  return r;
}
async function collect(log=console.log,localFiles=null){
  const metadata={retrieved:new Date().toISOString(),origin,scale,extent,meshes,
    source:'3D都市モデル（川崎市） / 国土交通省 Project PLATEAU、川崎市（外形・高さ・用途を抽出して加工）',
    license:'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/',files:[]};
  let files=[],buildings=[];
  if(localFiles)files=localFiles.map(f=>({name:f.name,local:f}));
  else for(const url of urls){
    log('カタログ取得中　'+url);
    try{
      const raw=await (await get(url,20000)).json();
      files=findFiles(raw);
      if(files.length){metadata.catalog=url;break}
      log('対象メッシュなし　'+JSON.stringify(raw).slice(0,180));
    }catch(e){log(e.message)}
  }
  if(!files.length)throw new Error('川崎市の対象メッシュが見つかりません。配信状況や接続を確認してください。');
  log(files.length+' ファイルを順に変換します。');
  for(const f of files){
    const {local,...meta}=f, counts={scanned:0,outside:0,noRing:0,noHeight:0,noUsage:0,measured:0,lod1Delta:0,lod1:0,lod0:0};
    const label=meta.code||meta.name, start=buildings.length;
    log(label+'　読込中');
    try{
      let body=local?local.stream():(await get(meta.url)).body;
      if(/\.gz$/i.test(meta.name||meta.url))body=body.pipeThrough(new DecompressionStream('gzip'));
      meta.bytes=await convert(body,buildings,counts);
      meta.counts=counts;meta.kept=buildings.length-start;
      log(label+'　'+meta.kept+' 件を抽出　'+(meta.bytes/1e6).toFixed(2)+' MB');
    }catch(e){buildings.length=start;meta.error=e.message;log(label+'　取得失敗　'+e.message)}
    metadata.files.push(meta);
  }
  if(!buildings.length)throw new Error('建物を抽出できませんでした。');
  metadata.failed=metadata.files.filter(f=>f.error).length;
  if(metadata.failed)log('注意　'+metadata.failed+' ファイルが欠損しています。');
  return {buildings,metadata};
}
return {collect,findFiles,parseBuilding,convert};
})();
if(typeof module!=='undefined'&&module.exports){
  module.exports=Plateau;
  if(require.main===module)(async()=>{
    const fs=require('node:fs'), path=require('node:path'),root=path.resolve(__dirname,'..');
    const arg=process.argv[2];
    const result=arg&&arg.endsWith('.json')?JSON.parse(fs.readFileSync(arg,'utf8')):await Plateau.collect(console.log,arg?process.argv.slice(2).map(name=>({name:path.basename(name),stream:()=>require('node:stream').Readable.toWeb(fs.createReadStream(name))})):null);
    if(!result.metadata||!result.buildings?.length||result.buildings.some(([h,xy])=>!(h===null||Number.isFinite(h))||xy.length<6||xy.length%2||!xy.every(Number.isFinite)))throw new Error('Invalid building records');
    for(const [p,data] of [['data/buildings.json',result.buildings],['sources/plateau.json',result.metadata]]){
      const dest=path.join(root,p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest+'.part',JSON.stringify(data));fs.renameSync(dest+'.part',dest);
    }
    console.log(result.buildings.length+' buildings, '+(result.metadata.failed||0)+' missing files');
  })().catch(e=>{console.error(e.message);process.exitCode=1});
}
