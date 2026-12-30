// VEHICLE STUDIO 0.2 • replaceable relief lettering. No image or font dependencies.
// Control points redrawn from the supplied visual references 03–04. Distances in mm.
'use strict';
window.pcxBadges=function(K){
 const {T,low}=K;
 const enamel=K.mat('PCX_SatinBadge',0xd5deea,.67,.24,{emissive:0x24303c});
 const silver=K.mat('PCX_DiamondCut',0xf4f9ff,.72,.22,{emissive:0x3b4352});
 const platinum=K.mat('PCX_BrightCut',low?0x717d8d:0x95a2b6,.81,.265,{emissive:0x151821});
 const blue=K.mat('PCX_IceBadge',0x24b7f1,.4,.24,{emissive:0x0086db,emissiveIntensity:.8});
 const edge=K.mat('PCX_ShadowBadge',0x212631,.42,.31);
 // Two-number rows are line ends, four are quadratic, six are cubic.
 function path(rows,hole=false){
  const g=hole?new T.Path():new T.Shape();
  g.moveTo(...rows[0]);
  for(const row of rows.slice(1))g[row.length===2?'lineTo':row.length===4?'quadraticCurveTo':'bezierCurveTo'](...row);
  g.closePath();return g
 }
 const wing=[
 path([[164,410],[157,394,147,383,136,372],[83,320],[59,295,65,261,98,246],[294,163,518,79,650,12],[636,70,621,88,581,103],[113,270],[93,279,93,295,103,307],[214,410]]),
 path([[121,311],[100,297,104,283,127,276],[493,153,562,135,608,116],[584,161,582,178,537,192],[235,274],[227,276,230,283],[121,311]]),
 path([[128,316],[560,205],[530,253,523,260,492,266],[287,307],[281,308,284,315],[153,341]]),
 path([[160,347],[506,281],[478,315,466,328,435,332],[351,345],[343,345,346,353],[189,374]]),
 path([[196,380],[360,361],[438,410],[227,410]])];
 const text=[
 path([[72,422],[126,422],[126,432],[114,432,113,436],[113,449],[153,449],[153,436],[153,432,141,432],[141,422],[195,422],[195,432],[181,432,181,436],[181,476],[181,481,195,481],[195,490],[141,490],[141,481],[153,481,153,476],[153,463],[113,463],[113,476],[113,481,126,481],[126,490],[72,490],[72,481],[85,481,85,476],[85,437],[85,432,72,432]]),
 path([[252,420],[286,420,307,433,307,456],[307,480,286,492,252,492],[216,492,197,479,197,456],[197,433,217,420,252,420]]),
 path([[309,422],[359,422],[398,471],[398,436],[398,432,385,432],[385,422],[428,422],[428,432],[414,432,414,436],[414,490],[377,490],[340,441],[340,476],[340,481,353,481],[353,490],[309,490],[309,481],[323,481,323,476],[323,436],[323,432,309,432]]),
 path([[432,422],[503,422],[529,422,543,436,543,456],[543,478,528,490,504,490],[432,490],[432,481],[445,481,445,476],[445,436],[445,432,432,432]]),
 path([[538,481],[549,481,553,475],[575,437],[578,432,560,432],[560,422],[615,422],[650,477],[653,481,665,481],[665,490],[607,490],[607,481],[619,481,618,476],[614,470],[573,470],[570,476],[568,481,581,481],[581,490],[538,490]])];
 text[1].holes.push(path([[252,433],[270,433,276,442,276,456],[276,471,270,479,252,479],[234,479,228,471,228,456],[228,441,234,433,252,433]],true));
 text[3].holes.push(path([[472,436],[472,477],[495,477],[508,477,512,469,512,456],[512,441,507,436,495,436]],true));
 text[4].holes.push(path([[581,458],[606,458],[593,437]],true));
 // Place the badge in a local tangent frame. Optional projection fits the hidden back to a curved shell.
 return function(parent,name,art,pos,rot,width,depth,surfaces){
  const group=K.group(parent,'Badge'+name,pos.map(v=>v*.001),rot);
  group.userData={replaceable:true,art,widthMM:width,normal:'+Z',source:'Hand-built relief'};
  const [contours,cx,cy,span]=art==='wing'?[[...wing,...text],367,252,596]:[text,368,456,593];
  const scale=width/span;
  const fit=new Map,ray=new T.Raycaster(),point=new T.Vector3(),inward=new T.Vector3();
  if(surfaces){
   group.updateWorldMatrix(true,false);surfaces.forEach(o=>o.updateWorldMatrix(true,false));
   inward.set(0,0,-1).transformDirection(group.matrixWorld)
  }
  function seat(x,y){
   if(!surfaces)return 0;
   const key=Math.round(x*10)+':'+Math.round(y*10);if(fit.has(key))return fit.get(key);
   point.set(x*.001,y*.001,.026).applyMatrix4(group.matrixWorld);
   ray.set(point,inward);
   const hit=ray.intersectObjects(surfaces,false)[0],h=hit?26-hit.distance*1000:0;
   const z=Math.abs(h)<23?h:0;fit.set(key,z);return z
  }
  function relief(material,level,height,lip){
   const opts={curveSegments:low?2:5,depth:height/scale,bevelEnabled:!low&&lip>0,bevelSegments:1,bevelSize:lip/scale,bevelThickness:lip/scale};
   const g=low?new T.ShapeGeometry(contours,2):new T.ExtrudeGeometry(contours,opts);
   // Reverse both vertical and depth axes to preserve winding.
   const p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=(p.getX(i)-cx)*scale,y=(cy-p.getY(i))*scale;
    p.setXYZ(i,x*.001,y*.001,(level+height-p.getZ(i)*scale+seat(x,y))*.001)
   }
   if(low){
    // A single planar face only has its Y axis reversed. Restore front-facing winding.
    const a=g.index.array;
    for(let i=0;i<a.length;i+=3){const first=a[i];a[i]=a[i+2];a[i+2]=first}
   }
   g.computeVertexNormals();g.clearGroups();
   K.mesh(group,name+'_'+material.name,g,material)
  }
  if(!low&&art==='pcx')relief(edge,-.35,depth*.72+.35,.68);
  const base=art==='pcx'?depth*.72:0;
  relief(art==='lcd'?blue:art==='wing'?silver:art==='pcx'?platinum:enamel,base,depth-base,art==='pcx'?.22:.02);
  return group
 }
};
