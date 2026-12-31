// Build a four-panel ground contact map from the displayed building masks.
// Coordinates use local metres. Keep the service ramp and station apron open.
let contactMap12;
function paintBlocks12(){
 const cells=[[187,194],[3020,355],[-2954,-1024],[0,3345]],n=1024,c=canvas(n*2,n*2),d=c.getContext('2d');
 d.fillStyle='white';d.fillRect(0,0,c.width,c.height);
 for(let t=0;t<4;t++){
  let [X,Z]=cells[t],block=canvas(n,n),p=block.getContext('2d'),scale=t===3?1.25:2;
  p.translate(n/2,n/2);p.scale(scale,scale);p.translate(-X,-Z);
  const rect=(x,z,w,h,a)=>{p.save();p.translate(x,z);p.rotate(a);p.fillRect(-w/2,-h/2,w,h);p.restore()};
  for(let i of activeForAO12(X,Z,n/(2*scale)+40)){
   let [x,z,w,h,code,f]=i;if(code>=3111)continue;
   p.beginPath();for(let j=0;j<f.length;j+=2)p.lineTo(f[j]/10,f[j+1]/10);p.closePath();p.fill()
  }
  for(let [x,z,w,h,,a] of malls)rect(x,z,w,h,a);
  rect(174.83,3046.5,20,14,-.086);rect(-36.05,3174.4,17,13,-.096);
  rect(178,220,150,32,.555);
  // Broad sky occlusion followed by the much tighter contact edge.
  for(let [factor,r] of [[.28,3.6],[.64,.68]]){
   d.globalAlpha=factor;d.filter='blur('+r*scale+'px)';d.drawImage(block,t%2*n,floor(t/2)*n)
  }
 }
 let map=new T.CanvasTexture(c);map.flipY=false;return map
}
function* activeForAO12(x,z,r){
 for(let i=floor((x-r)/TILE);i<=floor((x+r)/TILE);i++)for(let k=floor((z-r)/TILE);k<=floor((z+r)/TILE);k++){
  let b=cells.get(i*2000+k);if(b)yield* b.b
 }
}
function occlude12(m,soil=false){
 const prev=m.onBeforeCompile,cache=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>cache+'-ambient-ground';
 m.onBeforeCompile=function(s,renderer){
  prev.call(this,s,renderer);
  s.uniforms.blockMap={value:contactMap12||(contactMap12=paintBlocks12())};
  if(!soil)s.vertexShader='attribute float level12; varying float agl12;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n agl12=level12;');
  s.fragmentShader=(soil?'':'varying float agl12;\n')+'uniform sampler2D blockMap;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 loc=$XZ;
    vec2 center=loc.x>2000.?vec2(3020,355):loc.x< -2000.?vec2(-2954,-1024):loc.y>2050.?vec2(0,3345):vec2(187,194);
    vec2 off=loc.x>2000.?vec2(1,0):loc.x< -2000.?vec2(0,1):loc.y>2050.?vec2(1,1):vec2(0);
    vec2 mUV=(loc-center)*(loc.y>2050.?1.25:2.)/1024.;
    float blockDrift=max(abs(mUV.x),abs(mUV.y));
    if(blockDrift<.49&&$HEIGHT<2.4){
      float bOcclusion=1.-texture2D(blockMap,(mUV+.5+off)*.5).r;
      bOcclusion*=1.-smoothstep(.42,.49,blockDrift);
      bOcclusion*=1.-smoothstep(.0,2.4,abs($HEIGHT));
      outgoingLight*=1.-bOcclusion*.89;
    }
    #include <opaque_fragment>
  `.replace('$XZ',soil?'metres':'geo12.xz').replaceAll('$HEIGHT',soil?'0.0':'agl12'))
 }
}
// Soft, transient contact for parked cars and street trees in the current tile.
let contactPad12;
function contact12(g,x,z,w,d,a,y,alpha){
 const t=g.pad12||(g.pad12={p:[],uv:[],idx:[],c:[]}),k=t.p.length/3;
 let F=local(g,x,z,a);
 for(let i=0;i<4;i++){
  let u=i===1||i===2?1:0,v=i>1?1:0,[X,Z]=F.point((u-.5)*w,(v-.5)*d);
  t.p.push(X,y+ground(X,Z),Z);t.uv.push(u,v);t.c.push(alpha,alpha,alpha)
 }
 t.idx.push(k,k+2,k+1,k,k+3,k+2)
}
function contactMesh12(group,t){
 if(!contactPad12)contactPad12=new T.ShaderMaterial({
  transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:'varying vec2 st;varying float op;void main(){st=uv*2.-1.;op=color.r;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 st;varying float op;void main(){float side=length(max(abs(st)-.37,vec2(0.)));gl_FragColor=vec4(.023,.027,.031,op*(1.-smoothstep(0.,.61,side)));}'
 });
 let geo=new T.BufferGeometry();
 for(let [key,arr,j] of [['position',t.p,3],['uv',t.uv,2],['color',t.c,3]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,j));
 geo.setIndex(t.idx);group.add(new T.Mesh(geo,contactPad12))
}
