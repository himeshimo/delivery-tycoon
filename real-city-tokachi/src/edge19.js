// One local frame per Nambu ribbon. No extra meshes/materials per tile.
const Edge19=(()=>{
 // dev/kawasaki 26d6667 pavement.js, layer('curb') colours, slots and pitch.
 const edge={lip:0xd4cfc4,face:0x92928a,joint:0x434745,drain:0x313638,
  bar:0x787c7f,opening:.53,barWidth:.042,gap:.072,pitch:.53+13.3};
 // Hokkaido Regional Development Bureau, 道路設計要領 1.4 固定式視線誘導柱.
 const winter={setback:1.5,clear:5,length:1.2,shaft:.15,width:.35};
 function kerb(g,L,a,b,half,s,inlet,outlet,drain){
  if(b-a<.3)return;
  const off=s*(half+.018),outer=s*(half+.245);
  function section(u,h){
   const [x,z]=L.point(u,off),[X,Z]=L.point(u,outer);
   const y=ground(x,z),Y=ground(X,Z);
   return [[x,.058,z,y],[x,h-.024,z,y],[X,h,Z,Y],[X,.058,Z,Y]]
  }
  let left=section(a,inlet ? .104 : .213);
  function run(end,height){
   const right=section(end,height);
   for(let i=0;i<3;i++){
    const face=[left[i],left[i+1],right[i+1],right[i]];
    g.face(s===1?face:face.reverse(),i===1?edge.lip:edge.face,11,1,1,true)
   }
   left=right
  }
  const cut=Math.min(1.26,(b-a)*.4);
  const lo=inlet?a+cut:a,hi=outlet?b-cut:b;
  if(inlet)run(lo,.213);
  const spans=Math.ceil((hi-lo)/5.8);
  for(let i=1;i<=spans;i++)run(lo+(hi-lo)*i/spans,.213);
  if(outlet)run(b,.104);
  if(!drain)return;
  const o=s*(half-.102);
  L.line(a,o,b,o,.206,.091,0x888986);
  L.line(a,s*half,b,s*half,.039,.099,edge.joint);
  for(let u=lo+4.61;u<hi-.6;u+=edge.pitch){
   L.line(u,o,u+edge.opening,o,.219,.104,edge.drain);
   for(let i=0;i<5;i++){
    const j=u+.03+i*(edge.barWidth+edge.gap);
    L.line(j,o-.102,j,o+.102,edge.barWidth,.109,edge.bar)
   }
  }
 }
 function cover(g,L,u,v){
  const p=L.point(u,v);
  for(const [i,r] of [.355,.33,.302,.281].entries())g.disc(...p,.097+.003*i,r,[0x393935,0x706e68,0x313333,0x535556][i],20);
  for(let i=-2;i<=2;i++){
   const l=Math.sqrt(.064-.0081*i*i);
   L.line(u-l,v+i*.09,u+l,v+i*.09,.016,.111,0x343537)
   L.line(u+i*.09,v-l,u+i*.09,v+l,.013,.113,0x777773)
  }
 }
 function marker(g,L,u,side,half){
  const edge=side*(half-.22),o=side*(half+winter.setback);
  const top=winter.clear+winter.length+.084;
  const [x,z]=L.point(u,o);
  g.pole(x,z,-.5,top+.76,.069,0x707b81,8);
  L.box(u,top+.16,(o+edge)/2,.083,.088,Math.abs(edge-o)+.08,0x889399);
  L.box(u,top+.063,edge,.057,.21,.062,0x68757e);
  L.box(u,top+.13,o,.18,.284,.17,0x4c595f);
  for(let i=0;i<4;i++)L.box(u,top-.1125-.225*i,edge,.041,.225,winter.shaft,i%2?0xfffdf1:0xd22722);
  const point=(v,h)=>{const [X,Z]=L.point(u,edge+v);return [X,h,Z]};
  const cap=[point(-winter.width/2,top-.9),point(0,top-winter.length),point(winter.width/2,top-.9)];
  g.face(cap,0xd22722);g.face(cap.slice().reverse(),0xd22722)
 }
 return {kerb,cover,marker,winter,edge}
})();
