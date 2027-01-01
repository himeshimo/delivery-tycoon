// Himeyama/nambu-simulator @ f55cace443171e3b6fa390d719c99397c9f08187
// app/utility.js models, app/ground.js walk and zebra shaders (creator permission).
// See street16/README.md. Distances are metres in the local Tokachi frame.
const street16=(()=>{
const mergeGeometries=junction13.merge;
const SAG = 0.42; // 電線のたるみ (m)
const WIRES = [[9.86, -0.12, 0.013], [9.86, 0.45, 0.013], [9.86, 1, 0.013], [8.3, 0.24, 0.015], [8.05, 0.24, 0.015], [7.8, 0.24, 0.015], [6.25, 0.22, 0.032], [5.95, 0.22, 0.022]]; // [高さ, 車道の側への離れ, 太さ]
/** 形の全体に色を付ける。 */
function tint(g, value) {
  const f = g.index ? g.toNonIndexed() : g, c = new THREE.Color(value);
  f.deleteAttribute("uv");
  const data=new Float32Array(f.attributes.position.count*3);
  for(let i=0;i<data.length;i+=3){data[i]=c.r;data[i+1]=c.g;data[i+2]=c.b}
  f.setAttribute("color",new THREE.BufferAttribute(data,3));
  return f;
}
const box = (w, h, d, x, y, z, value) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), value);
const pipe = (r0, r1, from, to, x, z, value, sides = 10) => tint(new THREE.CylinderGeometry(r1, r0, to - from, sides).translate(x, (from + to) / 2, z), value);

/** 電柱。fine は細かい形か、loaded は変圧器が付くか。 */
function pole(fine, loaded) {
  const CONCRETE = "#a5a39c", STEEL = "#8f9696", parts = [pipe(0.165, 0.1, -0.3, 10.4, 0, 0, CONCRETE, fine ? 12 : 5)];
  parts.push(box(0.09, 0.09, 1.5, 0.12, 9.66, 0.42, STEEL)); // 腕金
  if (loaded) parts.push(pipe(0.26, 0.26, 7.9, 8.75, 0.47, 0, "#b4b8b6", fine ? 14 : 6));
  if (!fine) return mergeGeometries(parts);
  parts.push(box(0.05, 0.75, 0.1, 0, 8.05, 0.17, STEEL)); // 低圧の線の支え
  for (const [y, z] of WIRES.slice(0, 3)) parts.push(pipe(0.05, 0.035, y - 0.15, y, 0.12, z, "#e9e9e4", 8), pipe(0.03, 0.03, y - 0.1, y + 0.02, 0, z, "#e9e9e4", 6));
  for (const [y, z] of WIRES.slice(3, 6)) parts.push(pipe(0.04, 0.04, y - 0.06, y + 0.06, 0, z, "#e9e9e4", 8));
  parts.push(box(0.16, 0.34, 0.2, -0.3, 5.75, 0.24, "#3c4244"), box(0.3, 0.05, 0.05, -0.15, 6, 0.2, STEEL)); // 通信線の接続箱
  parts.push(pipe(0.172, 0.166, 0.5, 2, 0, 0, "#2c2d2c", 12)); // 足元の保護板。黄色と黒
  for (const y of [0.65, 1.05, 1.45]) parts.push(pipe(0.176, 0.174, y, y + 0.2, 0, 0, "#dcb420", 12));
  for (let i = 0; i < 12; i++) parts.push(box(0.03, 0.025, 0.42, 0, 2.6 + i * 0.45, 0, STEEL)); // 足場ボルト
  if (loaded) parts.push(pipe(0.27, 0.27, 8.7, 8.78, 0.47, 0, "#9ba09e", 14), box(0.5, 0.08, 0.1, 0.25, 7.86, 0, STEEL), pipe(0.03, 0.025, 8.75, 9.02, 0.4, 0.1, "#e9e9e4", 6), pipe(0.03, 0.025, 8.75, 9.02, 0.54, -0.1, "#e9e9e4", 6));
  return mergeGeometries(parts);
}

/** 1間分の電線。x は 0〜1 で、置くときに長さへ伸ばす。 */
function wires() {
  const position = [], normal = [], index = [], PARTS = 8, SIDES = 3;
  for (const [y, z, r] of WIRES) {
    const base = position.length / 3;
    for (let i = 0; i <= PARTS; i++) for (let k = 0; k < SIDES; k++) {
      const t = i / PARTS, a = (k / SIDES) * Math.PI * 2;
      position.push(t, y - SAG * 4 * t * (1 - t) + Math.sin(a) * r, z + Math.cos(a) * r);
      normal.push(0, Math.sin(a), Math.cos(a));
      if (i) { const p = base + (i - 1) * SIDES, q = p + SIDES, n = (k + 1) % SIDES; index.push(p + k, q + k, q + n, p + k, q + n, p + n); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}


// Neighbouring supports share the same segment orientation. Do not string
// across a rejected support, a railway, or above raised ground.
const shared=[],looks=[];
function built(x,z){
 const k=key(x,z);
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
  const cell=cells.get(k+u*2000+v);
  if(!cell)continue;
  for(let i=0;i<cell.b.length;i++){
   const house=cell.b[i];
   if(house[4]!==3101&&abs(x-house[0])<house[2]*.5+.86&&abs(z-house[1])<house[3]*.5+.86)return true
  }
 }
 return false
}
function utility(g,L,j,end,o,A,space,id){
 const types=g.signals13??=new Map(),bins=types.utility16??=[[],[],[]];
 const dir=A+(o>0?pi:0), next=j+space;
 function support(u){
  const p=L.point(u,o);
  if(overRoad(...p,.22)||blocksTrack(...p,10.6,1.21)||built(...p))return;
  return [p[0],ground(...p),p[1]]
 }
 const p=support(j);
 if(!p)return;
 const loaded=(Math.floor(j/space)+id)%3===0;
 bins[+loaded].push(new THREE.Matrix4().makeRotationY(-dir).setPosition(...p));
 if(next>=end)return;
 const q=support(next);
 if(!q)return;
 for(let k=1;k<8;k++){
  const t=k/8,b=L.point(j+t*space,o);
  if(ground(...b)>mix(p[1],q[1],t)+.093||blocksTrack(...b,10.4,3.6)||built(...b))return
 }
 const [a,b]=o>0?[q,p]:[p,q];
 // x∈[0,1]. Set the whole first column so the low-voltage conductors
 // meet both insulators on sloping streets without tilting the posts.
 const m=new THREE.Matrix4().makeRotationY(-dir).setPosition(...a);
 for(let i=0;i<3;i++)m.elements[i]=b[i]-a[i];
 bins[2].push(m)
}
function attach(group,bins){
 bins.forEach((list,i)=>{
  if(!list.length)return;
  const lines=i===2,shape=shared[i]??=(lines?wires():pole(true,!!i));
  shape.userData.shared13=true;
  const material=looks[+lines]??=(lines?new THREE.MeshBasicMaterial({color:0x252628}):
   new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72}));
  const obj=new THREE.InstancedMesh(shape,material,list.length);
  obj.name=['utility16.pole','utility16.transformer','utility16.wires'][i];
  list.forEach((m,j)=>obj.setMatrixAt(j,m));
  obj.castShadow=obj.receiveShadow=!lines;
  if(lines){group.add(obj);return}
  // Use the source's simplified supports beyond a tile's near field.
  const lod=new THREE.LOD(),far=shared[i+3]??=pole(false,!!i);
  far.userData.shared13=true;
  const proxy=new THREE.InstancedMesh(far,material,list.length);
  proxy.name=obj.name+'.far';
  proxy.instanceMatrix.copy(obj.instanceMatrix);
  obj.computeBoundingSphere();
  lod.position.copy(obj.boundingSphere.center);
  proxy.position.copy(lod.position).negate();obj.position.copy(proxy.position);
  lod.addLevel(obj,0);lod.addLevel(proxy,210,.1);group.add(lod)
 })
}
function mark(g,L,u,v,U,V,w,h,color){
 g.line(...L.point(u,v),...L.point(U,V),w,h,color,25)
}
function crossing(g,L,p,s,half,one,walk,d=Infinity){
 for(let j=-half+.6;j<half-.2;j+=.91)mark(g,L,p-1.7,j,p+1.7,j,.47,.11,ivory);
 const edge=half-.25,line=p+s*min(2.9,d-8.2-.22);
 // +u traffic is on the -v side of two-way streets in Japan.
 if(s<0||!one)mark(g,L,line,one?-edge:0,line,one?edge:s*edge,.38,.11,ivory);
 if(!walk)return;
 // Tactile tiles at the near curb; stay clear of the other carriageway.
 for(const sign of one?[-1]:[-1,1]){
  const v=sign*(half+.71);
  if(overRoad(...L.point(p,v),.33))continue;
  g.line(...L.point(p-1.5,v),...L.point(p+1.5,v),.6,.098,0xddae34,27)
 }
}
// Keep the terrain material and its existing ambient occlusion hook. Nambu
// PAINT.walk / PAINT.zebra use our shared aggregate in place of photo layers.
const prior=mat.onBeforeCompile;
mat.onBeforeCompile=function(shader,renderer){
 prior.call(this,shader,renderer);
 shader.fragmentShader=shader.fragmentShader.replace('    diffuseColor.rgb*=patina;',`
    if(cell==25.){
      float worn=smoothstep(.25,.8,rough12.b*.55+.55*(mask+.47)+.20*rough12.a-.05);
      diffuseColor.rgb=mix(vec3(.086,.088,.095),diffuseColor.rgb*.75*(.84+.16*rough12.a),mix(.16,.95,worn));
      patina+=.31*(rough12.a-.5);
      bump12=.133;polish=.78;
    }else if(cell==26.){
      vec2 tile=abs(fract(uv12*1.7)-.5);
      float joint=smoothstep(.44,.5,max(tile.x,tile.y))*(1.-smoothstep(10.,45.,dist12));
      patina=.78*(.82+.3*rough12.b)*(1.-.3*joint)*(.8+.4*(mask+.5))+.37*(rough12.a-.5);
      bump12=.135;
    }else if(cell==27.){
      vec2 tile=vec2(uvRep.x*20.,uvRep.y*2.);
      vec2 bead=fract(tile*5.)-.5;
      float close16=1.-smoothstep(5.,20.,dist12);
      patina-=.26*max(joint12(tile.x,.012),joint12(tile.y,.012));
      patina-=.4*bead.y*(1.-smoothstep(.22,.32,length(bead)))*close16;
      polish=.55;
    }
    diffuseColor.rgb*=patina;`)
};
return {utility,attach,mark,crossing}
})();
