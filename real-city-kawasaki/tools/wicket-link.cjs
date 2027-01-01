// Link Himeyama's app/wickets.js to REAL CITY's independently placed lanes.
// Calls from upstream station models retain the original multi-lane behavior.
'use strict';
module.exports=code=>{
 const replace=(from,to)=>{
  if(code.split(from).length!==2)throw Error('Verify app/wickets.js connection: '+from);
  code=code.replace(from,to);
 };
 replace('const total = (n) => WIDTH',
   'const rc = b.realCityLane, BROAD = rc?.opening ?? 0.9;\n  const total = (n) => WIDTH');
 replace('const ways = Array.from','const ways = rc ? [rc.direction] : Array.from');
 replace('cards && v && k % 4 > 1','cards && (rc || (v && k % 4 > 1))');
 replace('cell: [PLATE[0]','cell: rc ? rc.plate(Number(flip)) : [PLATE[0]');
 const fare='patch("fare", hump + 0.052, hump + 0.142, 0.04, 0.96);';
 replace(fare,'const first = b.part("wicket").uv.length;\n        '+fare+
  '\n        if (rc) rc.readers.set(end,{first,base:b.part("wicket").uv.slice(first)});');
 return code;
};
