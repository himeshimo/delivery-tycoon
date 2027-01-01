// Existing map coordinates in metres, camera height relative to the selected
// surface. The first group follows river beds, levees and bridge approaches.
// The second group compares the E60, separated grades, rail fill and rural road.
function terrainStops17R(){
 return [
  ['十勝川・帯広側堤防','TOKACHI LEVEE',
   [-166,73,-1848,-74,2,-1708],[-134,1.74,-1724.9,-43,1.5,-1701]],
  ['札内川・河川敷','SATSUNAI LEVEE',
   [2303,76,-318,2170,1,-351],[2264,1.70,-348,2200,4,-357]],
  ['十勝大橋・音更側取付','TOKACHI APPROACH',
   [359,81,-2298,238,3,-2202],[278.2,1.73,-2318.4,236,9.3,-2138]],
  ['札内橋・帯広側取付','SATSUNAI APPROACH',
   [2302,60,-577,2368,2,-684],[2326.3,1.72,-719.9,2460,6.9,-623]],
  ['帯広・広尾道の盛土','E60 EMBANKMENT',
   [-1221,66,8014,-1300,1,8127],[-1270,1.68,8123,-1192,4,8170]],
  ['国道236号・立体交差','ROUTE 236 UNDERPASS',
   [-1383,63,7969,-1445,2,8042],[-1426.9,1.69,8013.7,-1474,3.8,8092]],
  ['柏林台西・鉄道盛土','HAKURINDAI RAIL FILL',
   [-3387,64,-970,-3350,3,-876],[-3284,1.68,-928,-3340,4,-883]],
  ['空港連絡路・道道109号','AIRPORT ROAD 109',
   [-971,78,16826,-882,1,16785],[-896.7,1.71,16730,-873.4,4.9,16857]]
 ]
}
