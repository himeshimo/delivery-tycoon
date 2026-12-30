// Render a station-oriented plan; all positions in metres.
const fs=require('fs'),osm=require('../data/osm.json');
global.window={};require('../passage.js');const P=window.NoboritoPassage;
const dir='evidence/layout/';
const points=JSON.parse(fs.readFileSync(dir+'paths.json'));
const ink='#142e3c',sub='#465e69',accent='#006e62',orange='#b84823';
let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1344" font-family="Yu Gothic UI,Meiryo,sans-serif">';
const box=(x,y,w,h,f,st='none',r=0)=>out+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" stroke="'+st+'"/>';
const txt=(x,y,t,z=20,c=ink,b=600,a='start')=>out+='<text x="'+x+'" y="'+y+'" font-size="'+z+'" fill="'+c+'" font-weight="'+b+'" text-anchor="'+a+'">'+t+'</text>';
const path=(p,c,w=2,d='')=>out+='<polyline fill="none" points="'+p.map(x=>x.join(',')).join(' ')+'" stroke="'+c+'" stroke-linejoin="round" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
const dot=(x,y,r,c)=>out+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
box(0,0,1600,1344,'#f1f4f3');box(0,0,1600,105,ink);
txt(39,44,'登戸駅　踏切側の高架下と小田急マルシェ',32,'white',700);
txt(40,81,'REAL CITY   /   0.2.3     NOBORITO LAYOUT FIX',18,'#a0dbca');
txt(1552,63,'駅の軸を縦に表示　｜　北は左上 ↖',22,'white',600,'end');
box(36,129,1528,423,'#fff','#d4e0dd',10);
txt(61,151,'下河原踏切から生田緑地口へ',23);

// Undistorted overview, equal scale on both axes.
const uv=(u,v)=>[1112+9.65*u,363-9.65*v];
const vertices=r=>Array.from({length:r.p.length/2},(_,i)=>uv(...P.to(r.p[2*i],r.p[2*i+1])));
out+='<clipPath id="clip"><rect x="50" y="176" width="1500" height="358"/></clipPath><g clip-path="url(#clip)">';
for(let id of ['w675782333','w676757209','w881927691','w1011420823','w882337399','w666405989','w32695400','w718093357','w1358943168']){
 const r=osm.roads.find(r=>r.id===id);const street=r.kind==='tertiary';
 path(vertices(r),street?'#c5cfd2':'#eddfc5',street?47:24);
 if(street)path(vertices(r),'white',2,'14 7');
}
for(let r of osm.rails)if(r.name==='JR南武線'||r.name==='小田急小田原線')path(vertices(r),r.name==='JR南武線'?'#548275':'#7097ba',3);
box(993,293,240,124,'#dbded9',ink);
path([[-92.35,19.31],[-92.2,14.6],[-86.2,-4.5],[-63,9.5],[-56,13],[-51.7,15],[-46.9,16.1],[-41.7,16.2],[-27.5,12.1],[-17.7,10.3],[-12.66,10.04]].map(x=>uv(...x)),orange,5,'9 5');
path(points.path.map(x=>uv(...x)),accent,6);
out+='</g>';
dot(...uv(-92.35,19.31),9,orange);dot(...uv(-12.66,10.04),9,accent);
txt(255,195,'下河原踏切',21,orange);txt(343,252,'JR 南武線',17,'#275e4a');
txt(460,380,'踏切方面の歩行経路',19,orange);
txt(792,214,'踏切側の青い駅名板',19,accent);
txt(1065,344,'店舗',19,ink,700,'middle');txt(1065,374,'階段',16,sub,500,'middle');
txt(1131,156,'小田急線 高架',19,'#3d6d99');txt(1333,229,'生田緑地口 →',20,accent);
txt(717,475,'周辺車道',18,sub);
path([[286,444],[479,444]],ink,4);txt(286,430,'20 m',17);
txt(1520,546,'緑線は修正版の自動歩行経路',17,accent,600,'end');
function detail(x,now){
 const s=24,pt=(u,v)=>[x+363+u*s,929-v*s];
 const rect=(u,v,w,h,c,st='none')=>box(...pt(u,v+h),w*s,h*s,c,st);
 const word=(u,v,t,size=17,c=ink)=>txt(...pt(u,v),t,size,c,650,'middle');
 const ln=(a,c,w=3,d='')=>path(a.map(t=>pt(...t)),c,w,d);
 const door=(u,v,side)=>{ln([[u,v-.7],[u,v+.7]],'#fff',7);word(u+side*.6,v-.26,side>0?'→':'←',22,orange)};
 box(x,575,754,642,'white','#d0ddda',10);
 txt(x+25,617,now?'修正後　0.2.3 Layout Fix':'修正前　0.2.3',25,now?accent:sub,700);
 txt(x+720,616,'5 m',15,sub,600,'end');path([[x+600,631],[x+720,631]],sub,3);
 ln([[-13,10],[-2.49,8.79],[1.15,8.31],[14.7,6.9]],'#e4e9eb',94);
 word(8.12,9.46,'高架下の横断通路 →',16);
 word(-9.45,10.98,'踏切方面',16,sub);
 if(now){
   ln([[-12.65,12.15],[-12.65,7.5]],'#0079ba',9);
   word(-9.42,8.22,'青い駅名板',16,'#0079ba');
   rect(-5.28,-5.54,10,11.4,'#f7f0e3');
   rect(-11,-.06,5.81,5.5,'#f9dbbc',orange);word(-8.05,2.51,'吉野家',20);
   rect(-11,-5.54,5.81,5.48,'#ffeebe','#a38243');word(-8.05,-3,'日高屋',20);
   rect(4.63,-5.54,7.06,11.08,'#cee7dd',accent);
   word(8.1,.63,'スターバックス',17);word(8.1,-.39,'外側はデッキ下',14,sub);
   door(-5.19,2.48,-1);door(-5.19,-2.49,-1);door(4.63,-2.43,1);door(11.68,-2,-1);
   rect(-5.24,4.28,3.51,2.04,'#98a2aa');
   for(let i=0;i<6;i++)ln([[-5.21,4.28+i*.34],[-1.78,4.28+i*.34]],'white',1);
   ln([[-5.21,6.37],[-1.78,6.37]],'#0079ba',5);word(-6.53,7.01,'駅入口・6段',16,'#075b86');
   rect(.43,-5.53,3.64,.74,'#5d89a6');word(2.2,-6.51,'ロッカー',15,sub);
 }else{
   rect(-10.86,-5.54,7.46,11.06,'#f9dbbc',orange);word(-7.1,.47,'吉野家',20);
   rect(3.4,-5.54,7.46,11.06,'#cee7dd',accent);word(7.16,.47,'スターバックス',17);
   for(let v of [-2.5,2.5]){door(-3.4,v,-1);door(3.4,v,1)}
   ln([[-2.93,-5.91],[2.93,-5.91]],'#0079ba',8);word(-6.82,-6.61,'青い駅名板',17,'#0079ba');
 }
 rect(-1.61,1.23,3.22,5.2,'#b2bdc2');
 let l=now?-.32:-1.59,r=now?1.59:.32;
 for(let i=0;i<15;i++)ln([[l,1.23+i*.346],[r,1.23+i*.346]],'white',1.5);
 rect(now?-1.61:.32,1.23,1.29,5.2,'#536570');
 word(now?-.97:.97,3.29,'↑',22,'white');word(now?.64:-.64,3.35,'階段',15);
 word(.6,10.43,'上階の中央口へ ↑',15,sub);
 ln([[-14,-10.83],[14.8,-6.7]],'#e0e6e7',23);
 for(const [a,b] of now?[[-1.78,1.12],[1.69,.3],[-1.69,.3],[-6.43,3.39],[13.89,6.61],[-9,6.95]]:[[-3.24,.14],[3.24,.14],[-3.24,5.43],[3.24,5.43],[-3.24,-5.55],[3.24,-5.55],[-6.43,3.39],[13.89,6.61]])rect(a-.18,b-.18,.36,.36,ink);
 if(now){word(-3.48,5.01,'↓',20,ink);word(-.98,2,'ES',12,'white')}else word(.97,2,'ES',12,'white');const line=now?points.path.filter(a=>a[0]>-15&&a[0]<15):[[0,-9],[0,-6],[-.42,-4.18],[-1.99,-.83],[-2.48,2.44],[-2.49,5.54],[-1.74,7.51],[-.97,8.2],[.13,8.55],[9.63,7.44],[13.68,7.02]];
 ln(line,now?accent:'#6a7882',4,'7 4');
 txt(x+27,1192,now?'通路から右へ下りて店舗前へ。折り返して中央口へ上がる。':'道路側から進入し、正面の階段を左右から回り込む。',17,sub);
}
detail(36,false);detail(810,true);
txt(43,1256,'■  柱（主要部）　　→  店舗入口の向き　　ES  エスカレーター　　破線  歩行経路　　上図と下図は同じ方角',19);
txt(43,1294,'道路・線路は同梱の地理データ、店舗と階段はモデル上の位置。壁芯・間口・段差は推定。階段上部は省略。',17,sub);
txt(43,1323,'© OpenStreetMap contributors　｜　川崎市・国土交通省 PLATEAU　｜　国土地理院　｜　Himeyama 南武線シミュレーター 改変',16,sub);
fs.writeFileSync(dir+'plan.svg',out+'</svg>')
