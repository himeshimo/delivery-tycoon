// Reproduce the exact Kawasaki 2022 building layer with the original converter.
// Node.js 22+. No npm dependencies. See docs/buildings.md.
'use strict';

const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const Plateau = require('./plateau.js');
const T = require('../vendor/three.min.js');

const catalog = 'https://api.plateauview.mlit.go.jp/datacatalog/citygml/r:139.5571,35.6067,139.5799,35.6253?types=bldg';
const directory = 'https://assets.cms.plateau.reearth.io/assets/40/25bd0a-f174-4f55-a9bd-0e6868ece0ae/14130_kawasaki-shi_city_2022_citygml_4_op/udx/bldg/';
const codeList = 'https://assets.cms.plateau.reearth.io/assets/9b/60be03-b866-47d6-a77a-1abe289b8af3/14130_kawasaki-shi_city_2022_citygml_4_op_codelists.zip';
// Building_usage.xml in the corresponding official PLATEAU code lists.
const usageCodes = {
  401:'業務施設', 402:'商業施設', 403:'宿泊施設', 404:'商業系複合施設',
  411:'住宅', 412:'共同住宅', 413:'店舗等併用住宅', 414:'店舗等併用共同住宅', 415:'作業所併用住宅',
  421:'官公庁施設', 422:'文教厚生施設', 431:'運輸倉庫施設', 441:'工場',
  451:'農林漁業用施設', 452:'供給処理施設', 453:'防衛施設', 454:'その他', 461:'不明'
};
// Snapshot from the official bounding-box query above. 53393456 has no Kawasaki file.
const hashes = {
  53393424:'b3f40a968076158adc9dbbfcf5d21b49ecbac33393d58a49f3bcab4378d09d0c',
  53393425:'36d9d33661470aa5676c424b7cce375e3325abdc4186da8cf9a7f2dc0bc72970',
  53393426:'b58b3f720148e6dfae8d70e3e62810eef2e482f1ed63b7db5b2e1cb379820f10',
  53393434:'7a028e4ce783b7d6aa84cf363649528f0473441b1698d14526be39e2c7dffebc',
  53393435:'4e11eabf8d7e1a3b75905fa9db7591ba436162be379687559b2b44de7aeda08e',
  53393436:'eab4f73405c2d2e7edc85781637534a8148714b557c113906baad7c051d6517f',
  53393444:'b4b9f838f53a004104b8f3a4453897d357e51e3e699b07506c048a80ad98d3e9',
  53393445:'477358b7f0db8c4b523ac00f66f70e8905a2bd66ce31af079720fee865526dd8',
  53393446:'04da33a169a169fe9ae7d03829685db62ae258f912a76a5e66ef435a24ee967a',
  53393454:'36fa4b612adc9f1860ceca3a368bb76240381cab17a1903dd86c4abe4b19876e',
  53393455:'70521f4f8a6644c3b9944a084fbaeb8c7a9bdfb84904157be7b29db2d361b62e'
};
const layerHash = 'c1a12d9f765d1476898cd962608f0ebb961324fec4437f61e08ec6a4ca68a9f5';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const filename = code => code + '_bldg_6697_op.gml';

function verify({metadata:m, buildings}) {
  assert.deepEqual(m.origin, [139.5685,35.616]);
  assert.deepEqual(m.scale, [90596,110950]);
  assert.equal(m.extent,1024);
  assert.deepEqual(m.files.map(file=>file.code), Object.keys(hashes));
  assert.equal(m.failed,0);
  assert.deepEqual(m.usageCodes,usageCodes);
  const stats = {scanned:0, outside:0, retained:0, measured:0, lod1Delta:0, unknownUsage:0,
    minHeight:Infinity, maxHeight:-Infinity, boundaryBuildings:0, roofTriangles:0};
  for (const f of m.files) {
    assert.equal(f.sha256,hashes[f.code]);
    assert.equal(f.url,directory+filename(f.code));
    assert.equal(f.cityCode,'14130');
    assert.equal(f.year,2022);
    const c = f.counts;
    assert.equal(c.scanned,c.outside+f.kept);
    assert.equal(f.kept,c.lod1);
    assert.equal(f.kept,c.measured+c.lod1Delta);
    for (const key of ['scanned','outside','measured','lod1Delta']) stats[key]+=c[key];
    stats.retained+=f.kept;
  }
  assert.equal(stats.retained,buildings.length);
  const unique = new Set();
  for (const [h,xy,u] of buildings) {
    assert(Number.isFinite(h) && h>0 && h<500);
    assert(Object.hasOwn(usageCodes,u));
    if (u==='461') stats.unknownUsage++;
    stats.minHeight = Math.min(stats.minHeight,h);
    stats.maxHeight = Math.max(stats.maxHeight,h);
    assert(xy.length>=6 && xy.length%2===0 && xy.every(Number.isFinite));
    let x=0,y=0;
    const ring=[],points=new Set();
    for (let i=0;i<xy.length;i+=2) {
      x+=xy[i]; y+=xy[i+1];
      ring.push(new T.Vector2(xy[i],xy[i+1]));
      points.add(xy[i]+','+xy[i+1]);
    }
    assert.equal(points.size,ring.length);
    assert(Math.max(Math.abs(x),Math.abs(y))/ring.length<=m.extent);
    unique.add([...points].sort().join('/'));
    if (xy.some(v=>Math.abs(v)>m.extent)) stats.boundaryBuildings++;
    const area=Math.abs(T.ShapeUtils.area(ring));
    const triangles=T.ShapeUtils.triangulateShape(ring,[]);
    const roofArea=triangles.reduce((a,t)=>a+Math.abs(T.ShapeUtils.area(t.map(i=>ring[i]))),0);
    assert(area>0.2 && Math.abs(roofArea-area)<0.0001,'Roof triangulation failed');
    stats.roofTriangles+=triangles.length;
  }
  assert.equal(unique.size,buildings.length);
  assert.equal(digest(JSON.stringify(buildings)),layerHash,'Building layer differs from the release');
  return stats;
}

async function generate(sourceDir) {
  const sourceIDs = new Set();
  const files=Object.entries(hashes).map(([code,sha256])=>{
    const name=filename(code), url=directory+name;
    const file={code,cityCode:'14130',year:2022,spec:'4.1',maxLod:1,url,sha256};
    return {name,file,stream:async function() {
      let bytes;
      if (sourceDir) {
        let p=path.join(sourceDir,name);
        if (!fs.existsSync(p)) p=path.join(sourceDir,code+'.gml');
        bytes=fs.readFileSync(p);
        file.localModified=fs.statSync(p).mtime.toISOString();
      } else {
        const response=await fetch(url,{signal:AbortSignal.timeout(240000)});
        if (!response.ok) throw Error('HTTP '+response.status+' '+url);
        bytes=Buffer.from(await response.arrayBuffer());
        file.retrieved=new Date().toISOString();
      }
      assert.equal(digest(bytes),sha256,name+' の SHA-256 が配布時と異なります。');
      const xml=bytes.toString('utf8');
      assert(xml.includes('EPSG/0/6697') && xml.trimEnd().endsWith('</core:CityModel>'));
      for (const id of xml.matchAll(/<bldg:Building\s+gml:id="([^"]+)"/g)) {
        assert(!sourceIDs.has(id[1]),'Duplicate CityGML building '+id[1]);
        sourceIDs.add(id[1]);
      }
      return new Blob([bytes]).stream();
    }};
  });
  // Plateau.collect consumes synchronous stream functions. Delay acquisition until
  // each file is requested so a maximum of one uncompressed file is held at once.
  const localFiles=files.map(({name,stream})=>({
    name,
    stream:()=>new ReadableStream({
      async start(controller) {
        for await (const part of await stream()) controller.enqueue(part);
        controller.close();
      }
    })
  }));
  const result=await Plateau.collect(console.log,localFiles);
  const m=result.metadata;
  assert.equal(m.failed,0,'PLATEAU の取得・変換に失敗したため保存を中止します。');
  m.files.forEach((file,i)=>Object.assign(file,files[i].file));
  Object.assign(m,{catalog,codeList,usageCodes,buildingSHA256:layerHash,
    source:'3D都市モデル（Project PLATEAU）川崎市 2022年度（川崎市・国土交通省）を加工して作成。外周・高さ・用途コードを抽出し、範囲選択と座標変換を実施。',
    sourceURL:'https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022',
    excludedMeshes:['53393456'], converted:new Date().toISOString()});
  if (sourceDir) {delete m.retrieved; m.input='local';}
  m.validation=verify(result);
  assert.equal(sourceIDs.size,m.validation.scanned);
  return result;
}

async function main() {
  const {values:args}=parseArgs({options:{
    'source-dir':{type:'string'},output:{type:'string'},verify:{type:'boolean'}
  }});
  const dest=path.resolve(args.output || path.join(__dirname,'../data/plateau.json'));
  if (args.verify) {
    const data=JSON.parse(fs.readFileSync(dest,'utf8'));
    const check=verify(data);
    assert.deepEqual(check,data.metadata.validation);
    console.log('PASS',dest,check);
    return;
  }
  if (fs.existsSync(dest)) throw Error('既存ファイルを保護しました。--output で未使用の出力名を指定してください。');
  const data=await generate(args['source-dir']);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,JSON.stringify(data),{flag:'wx'});
  console.log('PASS',dest,data.metadata.validation);
}

main().catch(error=>{ console.error(error.message); process.exitCode=1; });
