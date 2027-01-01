/* Original, estimated interior fit-out for the Tokachi long-wheelbase Q1.
   The N4 plan informs zoning only. Coordinates describe this model in metres. */
window.TransitBusLayout=function createTokachiLayout(spec){
  const seats=[];
  const round=n=>Math.round(n*1000)/1000;
  function place(x,z,floorY,kind,group,facing='-Z'){
    const id='Seat_'+String(seats.length+1).padStart(2,'0'),folded=kind==='folded';
    const position=[x,round(floorY+.542),z];
    const eye=[x,round(floorY+1.18),z];
    const look=facing==='-Z'?[round(x*.55),round(eye[1]-.16),round(z-3.4)]:[round(x-2.5),round(eye[1]-.1),z];
    seats.push({id,node:id,position,eye,look,floorY,kind,group,facing,folded,
      usable:!folded,accessible:kind==='prioritySingle',width:['single','prioritySingle','wheelPerch'].includes(kind)?.461:.421});
    return id;
  }
  place(.836,-3.12,1.0925,'wheelPerch','frontAxle_R');
  if(!spec?.short&&spec?.number!=='60')place(-.872,-2.02,.35,'single','low_L1');
  if(!spec?.short)place(.856,-2.04,.35,'single','low_R1');
  const boardingSeat=place(-.872,-1.14,.35,'prioritySingle','low_L2');
  if(spec?.number==='60'){for(const x of [-.49,-.935])place(x,-2.04,.35,'double','suburban_L')}
  for(const x of (spec?.frontEntry?[.935]:[.493,.935]))place(x,-1.13,.35,spec?.frontEntry?'single':'double','low_R2');
  place(-.872,-.37,.35,'prioritySingle','low_L3');
  for(const z of [-.04,.49])place(1.042,z,.35,'folded','chairBay_R','-X');
  for(const [row,z,y] of [[1,1.93,.861],[2,2.78,1.085],[3,3.68,.948],[4,4.37,1.002]]){
    for(const [side,xx] of [['L',[-.936,-.491]],['R',[.491,.936]]])
      for(const x of xx)place(x,z,y,'double','raised_'+side+row);
  }
  for(const x of [-.923,-.461,0,.461,.923])place(x,5.074,1.115,'bench','rearBench');
  const chosen=seats.find(s=>s.id===boardingSeat);
  const middle=[-1.24,.35,.59],front=[-1.24,.35,-4.84];
  const view=(eye,look,fov)=>({eye,look,fov});
  const boardPath=[[-2.46,1.60,.59],[-1.66,1.61,.59],[-1.18,1.82,.59],[-.60,1.88,.59],[-.11,1.90,.36],[-.12,1.90,-.62],[-.36,1.84,-1.28],[-.65,1.70,-1.27],chosen.eye];
  const exitPath=[chosen.eye,[-.61,1.72,-1.30],[-.34,1.89,-1.40],[-.10,1.90,-2.08],[-.13,1.90,-3.18],[-.21,1.90,-3.96],[-.32,1.78,-4.49],[-.56,1.86,-4.83],[-1.12,1.83,-4.84],[-1.69,1.62,-4.84],[-2.46,1.60,-4.84]];
  const floorProfile=[[-5.52,.35],[1.32,.518],[1.63,.686],[3.78,.848],[4.66,.998],[5.44,.998]].map(([z,y])=>({z,y}));
  const wheelhouses=[];
  for(const z of [-3.18,2.82])for(const side of [-1,1])wheelhouses.push({side,axleZ:z,center:[side*.878,.70,z],size:[.626,.724,1.42],top:1.074});
  return {frontEntry:!!spec?.frontEntry,version:'0.4-R3',units:'m',seats,boardingSeat,boardPath:spec?.frontEntry?[...exitPath].reverse():boardPath,exitPath:spec?.frontEntry?[...boardPath].reverse():exitPath,floorProfile,wheelhouses,
    modelClearance:{frontSingleRows:1.23,rearDoubleRows:.54},
    entrance:middle,exit:front,zones:{wheelchair:{min:[.356,.35,-.34],max:[1.09,.35,1.235],foldedSeats:seats.filter(s=>s.folded).map(s=>s.id)},
      nonStep:{from:-5.52,to:1.32,floorY:.35},rearBench:{from:4.66,to:5.44,floorY:.998}},
    equipment:{farebox:{center:[.035,.853,-4.63],size:[.40,.936,.57]},
      ticketMachine:{center:[-.979,1.079,-.074],size:[.27,.38,.268]},
      driverPartition:{x:.244,fromZ:-5.05,toZ:-3.88}},
    views:{front:view([-.225,1.70,-3.34],[.152,1.092,-4.82],64),
      middle:view([-.54,1.535,1.265],[-.245,1.04,-.21],76),
      aisle:view([-.102,1.72,-3.48],[.012,1.44,3.54],66),
      reverse:view([.012,2.10,3.96],[-.01,1.47,-3.74],60),
      seat:view([.388,1.274,-1.923],[-.872,.990,-1.14],49),
      seated:view(chosen.eye,chosen.look,65),
      side:view([-4.50,1.84,1.68],[-1.21,2.17,2.10],31)}};
};
