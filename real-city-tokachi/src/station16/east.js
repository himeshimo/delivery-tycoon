// The free passage runs along u. The east approach looks along -u.
// Positive local x on the sign frame points to tracks 1/2 (-v).
const East16=(()=>{
 const axis=.553889,V=17.25,Q=37.2;
 const board={u:41.67,y:3.32,offset:1.344,w:2.14,h:.595,depth:.254};
 const guides={u:37.29,y:3.076,offset:1.385,w:1.29,h:.408};
 const camera=[47.1,1.84,17.25,37.1,1.84,17.25];
 const black=0x202128,panel=0xd8dadd,metal=0x97999f,navy=0x1c2439;
 function structure(g,S){
  const box=S.box;
  const cross=u=>local(g,...S.point(u,V),axis-pi/2);
  const at=(u,y,v)=>{const [x,z]=S.point(u,v);return [x,y,z]};
  const B=cross(board.u),Y=board.y;
  B.box(0,Y,0,5.13,.777,.232,black);
  for(const s of [-1,1]){
   B.box(0,Y+s*.38,0,5.16,.024,.253,0x34373c);
   B.box(s*2.56,Y,0,.04,.76,.256,0x181a21);
   // Each glass panel is recessed into a separate rebate in the steel case.
   for(const t of [-1,1]){
    B.box(s*board.offset,Y,t*.117,2.195,.65,.02,0x0d1014);
    B.box(s*.247,Y,t*.119,.024,.717,.023,0x111419);
   }
   for(const x of [.652,2.02]){
    B.box(x*s,3.947,0,.086,.503,.099,0x272831);
    B.box(x*s,3.723,0,.154,.043,.15,0x101319)
   }
  }
  // Both directions see the same platform numbers, on opposite sides of the aisle.
  for(const j of [-1,1]){
   const F=cross(guides.u),x=j*guides.offset;
   F.box(x,guides.y,0,1.335,.461,.143,black);
   for(const t of [-1,1]){
    F.box(x+t*.487,3.735,0,.039,.904,.039,black);
    F.sign(x,guides.y,t*.076,guides.w,guides.h,'@obi15p'+(j<0?'34':'12')+(t*j<0?'L':'R'),navy,0xffffff,t<0);
   }
  }
  // Backlit fascia beyond the two suspended arrows.
  const D=cross(26.6);
  D.box(0,3.259,0,8.465,.876,.24,metal);
  for(const s of [-1,1]){
   D.sign(-s*.999,3.26,s*.128,6.43,.837,s>0?'@obi15exitW':'@obi15exitE',0xf7cf38,black,s<0);
   D.sign(s*3.17,3.26,s*.128,1.89,.837,'@obi15teal',0x127165,panel,s<0);
   D.box(s*2.767,4.434,0,.066,1.494,.069,metal)
  }
  const R=cross(22.48);
  R.box(2.655,2.745,0,1.37,.53,.12,metal);
  for(const s of [-1,1]){
   R.box(2.655+s*.49,4.02,0,.035,2.224,.03,metal);
   R.sign(2.655,2.745,s*.065,1.32,.49,'@obi15rental',0x237354,panel,s<0)
  }
  // A continuous ceiling extends across both lines of wickets and into
  // the paid areas, ending before the existing vertical circulation shafts.
  box(37.7,4.696,V,17.71,1.02,8.5,0xd9dbdd);
  for(const s of [-1,1]){
   box(37.15,4.696,V+s*7.86,14.28,1.02,7.22,0xd9dbdd);
   for(const u of [30.47,43.86]){
    box(u,4.142,V+s*7.82,.12,.106,6.99,0xfffce8);
    box(u,4.11,V+s*7.82,.034,.086,6.99,metal)
   }
   box(Q,4.128,V+s*11.11,13.98,.119,.46,0xe7e9e6);
   box(Q,4.036,V+s*10.908,14.02,.085,.07,0xfff9dc);
   for(let u=30.05;u<44.2;u+=1.57)
    box(u,4.18,V+s*7.86,.011,.014,7.21,0xa7a9a9);
   for(let d=5.61;d<10.8;d+=1.57)
    box(37.15,4.18,V+s*d,14.27,.014,.011,0xadb0b3);
   for(let u=29.7;u<46;u+=1.57)
    box(u,4.18,V+s*2.125,.011,.014,4.237,0xa2a6aa);
   for(const u of [30.73,33.3,36.2,42.48,45.31]){
    if(u!==36.2)lamp(u,V+s*1.62);
    lamp(u,V+s*3.48)
   }
   for(const d of [5.54,7.87,10.16])for(const u of [31.67,34.49,37.2,39.91,42.73]){
    if(d===10.16&&u===37.2)continue;
    lamp(u,V+s*d)
   }
   for(const u of [48.32,52.72,57.12,61.52]){
    box(u,5.023,V+s*1.86,1.82,.135,.82,0xb6b7ba);
    box(u,4.945,V+s*1.86,1.75,.035,.755,0xfffef3)
   }
  }
  function lamp(u,v){
   const pt=S.point(u,v);
   g.pole(...pt,4.132,.056,.157,0x5a5a5b,16);
   g.disc(...pt,4.13,.137,0xfffef5,16)
  }
  for(const u of [29.02,46.44]){
   box(u,4.632,V,.168,.96,8.48,0xe0e1e3);
   box(u,4.145,V,.183,.026,8.48,metal)
  }
  // Newspaper cases, rental window and wall lining continue behind the exits.
  for(const j of [-1,1]){
   const F=local(g,...S.point(28.173,V+j*3.92),axis+(j>0?pi:0));
   F.box(0,2.4,-.179,10.87,4.49,.336,0xc8c8c9);
   F.box(0,.297,.011,10.87,.205,.069,0x666569);
   for(let n=-5;n<=5;n++)F.box(n*.941,2.32,.005,.012,4.24,.014,0x727477);
   if(j<0){
    F.box(-.899,1.731,.134,5.07,2.966,.379,0xc6cfd1);
    F.sign(-.899,1.905,.341,4.913,1.47,'@obi15office',0x969a9b);
    F.box(-.899,1.203,.333,5.21,.064,.523,0xbd8f57);
    F.box(-.899,2.984,.332,5.161,.493,.464,0x198672);
    F.sign(-.899,2.984,.57,1.82,.45,'@obi15rental',0x198672);
   }else for(let n=-2;n<=2;n++){
    F.box(n*1.381,1.729,.068,1.19,1.636,.128,metal);
    F.sign(n*1.381,1.729,.151,1.139,1.573,n%2?'@obi15map':'@obi15travel',0xffffff)
   }
  }
  const centre=38.74;
  const ring=(r,a,y)=>at(centre+r*cos(a)*1.22,y,V+r*sin(a));
  for(let i=0;i<56;i++){
   const a=i*tau/56,b=(i+1)*tau/56;
   for(const [r,h,t,H,c] of [[2.531,4.172,2.515,4.065,0x9d9fa4],[2.515,4.065,2.47,4.028,0xd0d1d5],
     [2.47,4.028,2.342,4.048,0xfffce6],[2.342,4.048,2.299,4.122,0xf8f9ff],[2.298,4.122,2.12,4.176,0xe6e6ea],
     [.73,4.09,.695,3.966,0xbfc1c6],[.695,3.966,.528,3.864,0xfffadd],[.528,3.864,.07,3.829,0xfffbe7]]){
    g.face([ring(r,a,h),ring(r,b,h),ring(t,b,H),ring(t,a,H)],c)
   }
   // Pleated reflector recessed into the luminous rim.
   const fold=i%2===0?.029:0;
   g.face([ring(2.126,a,4.163-fold),ring(2.126,b,4.134+fold),
           ring(.711,b,4.052+fold),ring(.711,a,4.081-fold)],i%2?0xeaeaec:0xdedfe3);
  }
  g.pole(...S.point(centre,V),3.981,.211,.145,metal);
  for(const j of [-1,1]){
   const north=j<0;
   // The staff windows are on the approach side, not in either ticket lane.
   const A=local(g,...S.point(41.14,V+j*3.33),axis+(north?0:pi));
   A.box(0,1.611,-.536,2.33,2.86,1.056,panel);
   A.box(0,3.178,-.506,2.287,.276,.982,0x728991,15);
   A.box(0,3.339,-.531,2.416,.054,1.167,0xc3c4c4);
   A.box(0,3.033,-.492,2.349,.039,1.162,metal);
   for(let i=-2;i<=2;i++)A.box(i*.563,3.18,-.013,.03,.27,.034,metal);
   // Glazed return towards the end wicket.
   const inset=north?-1:1;
   A.box(1.171*inset,1.855,-.536,.034,1.265,1.047,0x657886);
   const sideGlass=local(g,...S.point(39.946,V+j*3.865),axis+pi/2);
   sideGlass.sign(0,1.856,0,1.001,1.224,'@obi15office',0x989898);
   A.box(1.174*inset,2.484,-.537,.112,.044,1.044,metal);
   A.box(1.187*inset,1.158,-.537,.022,.054,1.048,0x775839);
   A.box(1.184*inset,1.24,-.537,.189,.058,1.071,0xc7945d);
   for(const j of [-1,0,1])A.box(1.202*inset,1.871,-.533+j*.493,.026,1.274,.031,metal);
   A.box(0,.272,.006,2.33,.171,.067,0x50525b);
   for(let i=-3;i<=3;i++)A.box(i*.375,1.611,.002,.011,2.85,.013,0x959799);
   A.box(0,2.753,.066,2.19,.501,.144,metal);
   A.sign(0,2.754,.147,2.14,.462,north?'@obi15serviceN':'@obi15serviceS',navy);
   A.box(0,1.844,.045,2.16,1.276,.171,0x646e76);
   A.sign(0,1.843,.14,2.141,1.228,'@obi15office',0x929898);
   for(let i=-2;i<=2;i++)A.box(i*.526,1.848,.168,.036,1.244,.067,metal);
   A.box(0,1.235,.183,2.22,.067,.464,0xc88c4d);
   A.box(0,1.199,.191,2.22,.019,.415,0x8f6a4a);
   for(let i of [-.87,.16,.813]){
    A.box(i,1.424,.259,.219,.31,.035,metal);
    A.sign(i,1.424,.282,.197,.296,'@obi15leaflet',0xf5f2e6)
   }
   for(let t of [-1,1]){
    A.box(1.135*t,1.896,.059,.181,1.82,.033,0x555454);
    for(let k=0;k<7;k++)A.box(1.136*t,1.574+k*.171,.084,.122,.017,.023,0xe1dcd3)
   }
   // Public notices and a timetable case, with a timber leaflet rack.
   const P=local(g,...S.point(43.363,V+j*3.361),axis+(north?0:pi));
   P.box(0,2.035,-.19,2.17,3.684,.376,0xe1e2e3);
   P.box(0,.265,.012,2.17,.155,.041,0x5c6164);
   P.box(0,1.784,.052,1.811,1.725,.086,0x9ca1a7);
   for(const t of [-1,1])P.sign(.444*t,1.785,.104,.862,1.674,
     north?(t<0?'@obi15leaflet':'@obi15travel'):(t<0?'@obi15map':'@obi15leaflet'),0xffffff);
   if(north){
    const x=-.26;
    // Pamphlet spines in the two shelves.
    for(let r=0;r<2;r++)for(let i=0;i<9;i++){
     P.box(x-.334+i*.08,.398+r*.492,.509,.052,.229,.022,
        [0x5c8886,0xc5b895,0x345063,0xb36754,0xbdb9ad][(i+r*2)%5])
    }
    for(const t of [-1,1])P.box(x+t*.413,.744,.307,.034,1.085,.536,0x936a44);
    for(let k=0;k<3;k++)P.box(x,.26+k*.496,.308,.86,.032,.553,0xb58c57);
    for(let row=0;row<2;row++)for(let k=0;k<6;k++){
     P.box(-.52+k*.114,.398+row*.492,.359,.071,.243,.272,k%2?0xbfc3bb:0xe4e6e6)
    }
    for(let k=0;k<4;k++){
     P.box(x-.314+k*.204,1.42,.239,.184,.313,.046,0xd8e2df);
     P.sign(x-.314+k*.204,1.42,.265,.18,.31,k%2?'@obi15travel':'@obi15leaflet',0xffffff)
    }
   }else{
    P.box(.31,1.047,.407,1.22,1.628,.058,metal);
    P.sign(.31,1.049,.443,1.181,1.571,'@obi15map',0xffffff);
    for(const t of [-1,1])P.box(.31+.55*t,.232,.42,.071,.088,.424,black)
   }
   // The gates open directly onto the paid concourse. Keep the full
   // width below the ceiling clear, including the former sign backing.
   const F=local(g,...S.point(Q,V+j*4.25),axis+(north?0:pi));
   const side=north?1:-1;
   // Finish the ends of the return walls without freestanding gateposts.
   F.box(-side*3.639,2.16,-.161,.279,3.962,.444,panel);
   F.box(-side*3.639,.306,-.157,.288,.252,.458,0x63656a);
   // End fence and narrow reader post on each side of the lane group.
   for(const [x,width] of [[-2.42,1.76],[2.886,.645]]){
    F.box(x,.441,-.581,width,.043,.071,metal);
    F.box(x,1.27,-.581,width,.056,.078,metal);
    for(let i=0;i<=Math.round(width/.095);i++)F.box(x-width/2+i*width/Math.round(width/.095),.838,-.581,.019,.815,.031,metal)
   }
   F.box(-side*2.846,.958,.062,.167,1.54,.163,metal);
   F.box(-side*2.846,1.654,.14,.211,.342,.173,0x469647);
   F.box(-side*2.846,1.662,.238,.149,.202,.025,0x112d3d);
   F.box(-side*2.846,1.573,.25,.121,.029,.027,0x6badd1);
  }
 }
 return {board,guides,camera,structure}
})();
