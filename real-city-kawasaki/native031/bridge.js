// Private build, loaded inside the pinned main module. No replacement physics.
const rc031 = {THREE,walker,route,lines,noborito,startWalk,platformNow,turnstiles,escalators,cabin,world,camera,renderer,scene,terrain,land,town,light,post,rides,streetcars,signals,crossings,gates,settle,platformSpot,setAuto,setGrade,alight,prepare,pace,focus,setView,resize,roam,putWalker,platformAt,ownTrack,doorsOpen,
  current:()=>({view,busy,doorWidth,arrived,next,way,line,position,speed,clock,auto,stations,doors,grade})};
const rcTest=new URLSearchParams(location.search).has('test');
if(rcTest){window.RC031=rc031;pace.fixed=true;setGrade(0)}
if(new URLSearchParams(location.search).has('playtest')) window.RC031=rc031
