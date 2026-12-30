// Node.js 22+ ; fixtures are synthetic, and never enter the dataset.
'use strict';
const p=require('./plateau'),a=require('node:assert/strict');
const meshes=[24,25,26,34,35,36,44,45,46,54,55,56].map(s=>'533934'+s);
const center=[139.5685,35.616],extent=1024;
const cells=new Set();
for(let y=-extent;y<=extent;y+=8)for(let x=-extent;x<=extent;x+=8){
 const r=Math.floor((center[1]+y/110950)*120),c=Math.floor((center[0]+x/90596-100)*80);
 cells.add([Math.floor(r/80),Math.floor(c/80),Math.floor(r/10)%8,Math.floor(c/10)%8,r%10,c%10].join(''));
}
a.deepEqual([...cells].sort(),meshes);
const city=(year,cityCode)=>({year,cityCode,files:{bldg:[...meshes,'53393536'].map(code=>({url:'https://assets.cms.plateau.reearth.io/assets/x/udx/bldg/'+code+'_bldg_6697_op.gml',code}))}});
const files=p.findFiles({cities:[city(2020,'14130'),city(2022,'14130'),city(2025,'13219')]});
a.deepEqual(files.map(f=>f.code),meshes);a.ok(files.every(f=>f.year===2022));
const ring=z=>'<gml:exterior><gml:LinearRing><gml:posList>35.616 139.5685 '+z+' 35.616 139.5686 '+z+' 35.6161 139.5686 '+z+' 35.616 139.5685 '+z+'</gml:posList></gml:LinearRing></gml:exterior>';
const first='<bldg:Building gml:id="a"><bldg:usage codeSpace="test">101</bldg:usage><bldg:lod1Solid><gml:Solid><gml:exterior>'+ring(10)+ring(35)+'</gml:exterior></gml:Solid></bldg:lod1Solid></bldg:Building>';
const second='<bldg:Building><bldg:lod0RoofEdge>'+ring(5)+'</bldg:lod0RoofEdge></bldg:Building>';
const third=first.replace('gml:id="a">','gml:id="b"><bldg:measuredHeight uom="m">20.81</bldg:measuredHeight>');
const stream=new ReadableStream({start(c){const data=new TextEncoder().encode(first+second+third+first.replaceAll('139.568','139.658'));for(let i=0;i<data.length;i+=37)c.enqueue(data.slice(i,i+37));c.close()}});
const b=[],stats={scanned:0,outside:0};
p.convert(stream,b,stats).then(()=>{
 a.equal(stats.scanned,4);a.equal(stats.outside,1);a.equal(b.length,3);
 a.deepEqual(b[0],[25,[0,0,9.1,0,9.1,11.1],'101']);a.equal(b[1][0],null);a.equal(b[1][2],null);a.equal(b[2][0],20.81);
 console.log('PASS   PLATEAU JIS meshes, city/year selection, stream boundaries, solid, measured, missing, crop');
});
