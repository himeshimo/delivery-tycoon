// Six garage illustrations. A common palette and cargo emblem tie the fleet together.
(() => {
  'use strict';
  const D=globalThis.DT;
  const ink='#07121c',rim='#698495',dark='#243544',steel='#a8c0cc',white='#f3fbff';
  const lime='#bcfc56',shade='#729f34',shine='#defd9a',amber='#ffc853';
  const path=(d,fill,stroke='none',width=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const wire=(d,stroke=ink,width=1.4)=>path(d,'none',stroke,width);
  const box=(x,y,w,h,r,fill,stroke='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
  const dot=(x,y,r,fill,stroke='none',sw=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
  const at=(x,y,content,scale=1)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+content+'</g>';
  const mark=(x,y,s=1)=>at(x,y,
    '<g transform="translate(-8 -7) scale(.34 .30) skewX(-17)">'+
    path('M21 4H48Q64 4 61 22Q59 40 42 40H21V24H33V31H39Q49 31 49 21Q49 13 41 13H21ZM11 16H37V21H11ZM9 24H18V29H9ZM15 8H18V13H15Z',ink)+'</g>',s);
  function cargo(x,y,s=1){
    return at(x,y,box(1,0,33,29,3,lime,ink,2.2)+path('M1 6V3Q1 0 4 0H30Q34 0 34 4V6Z',shine,ink,1.5)
      +path('M2 22L27 23L31 7H33V26Q33 28 29 28H4L2 27Z',shade)
      +box(.4,24,33.5,2.3,.5,dark)+box(1,6,33,1,0,ink)+box(14,5,7,4,1,dark)+box(3,2,20,1,.5,white)
      +mark(16,15,.95)+box(6,27,23,3,.8,ink),s);
  }
  function wheel(x,y,r,bike=false){
    const count=bike?12:6;
    const spokes=Array.from({length:count},(_,i)=>'<g transform="rotate('+360*i/count+')">'+
      wire(bike?'M0 0L1-14':'M-1 0L3-10',bike?rim:steel,bike?.85:2.15)+'</g>').join('');
    const rings=bike?
      dot(0,0,16,'none',ink,3.6)+dot(0,0,14.4,'none',steel,1.35):
      dot(0,0,17,ink,'#486071',.95)+wire('M-15 0A15 15 0 0 1 13-7','#3e4f5c',1.5)+dot(0,0,11.4,dark,steel,1.5)+dot(0,0,9.3,ink,rim,.8);
    return at(x,y,rings+spokes+dot(0,0,bike?3:5,steel,ink,1.35)+dot(0,0,1.86,rim,ink,1),r/17);
  }
  function bicycle(motor){
    return wheel(32,63,20,true)+wheel(122,63,20,true)
      +wire('M31 63L13 40H46L31 63M10 40H44',steel,1.8)+cargo(10,11,.91)
      +wire('M11 60Q17 33 48 47M104 54Q114 34 139 49',ink,4)
      +wire('M11 60Q17 33 48 47M104 54Q114 34 139 49',rim,1.6)
      +wire('M31 63L53 35L66 65L31 63M66 65L105 35M56 41Q89 51 107 33L110 44Q113 58 122 63M53 35L49 25M107 35L102 20L95 17',ink,6)
      +wire('M31 63L53 35L66 65L31 63M66 65L105 35M56 41Q89 51 107 33L110 44Q113 58 122 63M53 35L49 25M107 35L102 20L95 17',lime,3.1)
      +path('M43 24Q43 21 52 23L65 25Q67 28 59 28L46 29Z',dark,ink,2)
      +wire('M45 23L65 25M102 23L95 18',steel,1.3)
      +wire('M88 16L98 17',rim,4)+wire('M97 18C111 17 120 31 106 38',steel,1)
      +path('M107 30L133 27L129 41H111Z',dark,steel,1.4)+wire('M113 30L116 40M119 30L121 40M125 29L126 40',rim,1)
      +dot(128,43,2.5,white,amber)+dot(66,65,7,dark,steel,1.5)+wire('M60 58L72 72H78',steel,2.6)
      +(motor?path('M70 55L95 36L102 43L76 64Z',dark,ink,2)+wire('M73 56L96 39',steel)+path('M80 52L84 45L85 49L92 47L84 56L84 52Z',lime)+dot(32,63,6,dark,steel,2):'');
  }
  const stand=wire('M69 64L61 83H70',ink,4)+wire('M69 65L62 82H69',rim,1.5);
  const mirror=wire('M100 30L96 17L89 13',ink,3)+wire('M100 30L96 17L89 13',steel,1.2)+
    path('M82 9Q85 7 92 10L93 14L90 16L82 13Z',dark,ink,1.7)+wire('M83 9L91 11',steel);
  const fork=wire('M104 33L118 67',ink,7)+wire('M104 33L118 67',steel,3.8)+wire('M113 56L117 66',rim,2)
    +dot(118,67,3,dark,white,.9)+path('M98 59Q105 47 118 47Q132 47 138 58L124 54L115 54Z',lime,ink,1.8)
    +wire('M110 50Q123 44 135 55',shine,1.45);
  const transmission=path('M35 61L58 56Q67 58 64 68L35 72Q28 70 31 64Z',dark,ink,2)
    +wire('M34 62L56 59',steel,1.35)+dot(36,67,3.4,rim,ink,1.4)+dot(60,63,4,rim,ink,1.4)
    +path('M18 64L47 70L45 75L19 72L15 70Z',ink,ink,2)+wire('M20 67L41 71',steel,2.5);
  const rearPanel=path('M14 37Q26 33 45 35L70 41Q76 45 78 56L69 65L62 63Q59 46 30 50L22 47L14 45Z',lime,ink,2.2)
    +path('M24 44Q41 49 54 44L69 43L75 55L66 57L59 53L33 48Z',shade)
    +path('M15 37L29 37L24 44H15Z','#ff5c45',ink,1.35)+wire('M16 39H23','#ffd28f',1.6)
    +wire('M32 38L52 40',shine,2.45)+wire('M22 47L17 57L11 55',ink,4)
    +wire('M17 55L12 54',white,1.7)+path('M50 44H63L57 48H43Z',dark)+wire('M52 45H59',white,.92);
  const saddle=path('M40 37L42 32Q43 30 50 31L59 34Q62 35 70 35L75 35Q81 36 79 42L76 44L48 41Z',dark,ink,2)
    +wire('M44 32Q50 31 59 35L76 37',rim,1.7)+wire('M43 39L74 42',ink);
  function scooter(roof,fast) {
    const wheels=(roof?wheel(23,65,16):'')+wheel(36,67,17)+wheel(118,67,17);
    const fairing=fast?
      path('M69 39L75 43L85 53L96 43L100 24L128 30L121 42L110 44L100 56L92 65L65 65L62 58Z',lime,ink,2.5)
      +path('M95 44L111 38L92 61H69L79 57L86 57Z',shade)
      +path('M98 24L102 9L115 15L123 29Z',dark,ink,2)+wire('M103 10L114 16L121 28',steel,2)
      +path('M106 30L127 31L120 38L115 38Z',white,ink,1.6)+wire('M116 40L119 40',amber,2.4)
      +path('M62 43L74 42L86 55H71L58 50Z',dark,ink,1.6)+wire('M68 47L77 51',steel,1.7)
      +path('M92 50L101 45L97 50L89 55Z',white):
      path('M71 43L78 43L76 55L89 55Q104 44 94 30L108 30Q117 40 112 47L98 59L95 65L66 65L65 57Z',lime,ink,2.2)
      +path('M70 44H78L76 54H89L94 50L92 58H69Z',dark,ink,1.3)
      +path('M104 34L111 34L113 42L108 47L96 56L102 45Z',white)
      +path('M67 61L96 60L108 49L98 61L96 64H67Z',shade)
      +wire('M71 58L89 58',steel,1.6)
      +path('M96 25L108 23Q117 22 116 31L112 34L95 32L92 28Z',lime,ink,2)
      +path('M109 24Q116 21 117 30L114 33L109 33Z',white,ink,1.3)+dot(105,39,2,amber,ink,.9);
    const canopy=roof?
      path('M91 10Q111 11 118 40L111 38L96 15L63 15L52 34L47 33L58 10Z','#75b2c059',ink,2.9)
      +wire('M48 32L57 10L98 10Q113 11 119 37',steel,2.8)
      +path('M47 10Q46 5 55 5L98 5Q105 5 110 12L61 11L52 34L46 33Z',lime,ink,1.9)
      +wire('M55 7L100 7',white,2.1)+wire('M113 24L110 37',ink,1.7)+wire('M106 28L113 20',steel,1.4)+box(110,18,8,5,2,dark,ink):mirror;
    return wheels+stand+fork+canopy+fairing+rearPanel+saddle+
      wire('M85 27L99 28',ink,5.5)+wire('M86 26L97 27',rim,1.95)+
      transmission+wire('M16 35H46',steel,2.4)+cargo(roof?5:10,roof?3:5,roof?1.08:1);
  }
  function van(){
    return path('M9 67L9 22Q9 11 21 11H99Q111 11 116 21L130 40L145 48L148 66L144 71H12Z',lime,ink,2.6)
      +path('M11 48L79 60H143L144 69H12Z',shade)+wire('M15 14L106 14',shine,3)
      +path('M91 19H107L124 41H91Z',dark,ink,2)+path('M95 21H105L115 34L99 30Z','#6896a7')
      +path('M123 40L129 40L114 20L110 20Z',white)
      +wire('M86 17V61H106M81 19V59M126 43L126 55',dark)
      +box(95,45,8,2.5,1,dark)+box(120,36,10,6,2,dark,ink)+
      box(9,45,6,15,1.8,'#ff7448',ink)+box(10,52,4,3,0,white)
      +box(135,48,11,6,1.5,white,ink)+box(6,63,145,9,2.3,dark,ink,1.9)
      +box(134,59,12,5,.75,amber,ink)+box(57,66,41,1.7,.7,rim)
      +mark(43,33,2.15)+wire('M18 47H72',white,2)+wire('M18 51H58',white,1.1)
      +wheel(35,69,15)+wheel(118,69,15);
  }
  const fleet=Array.from({length:6},(_,i)=>
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 92" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+
    '<ellipse cx="79" cy="84" rx="71" ry="4" fill="#030913" opacity=".58"/>'+
    (i<2?bicycle(i===1):i===5?van():scooter(i===3,i===4))+'</svg>');
  D.vehicleArt=s=>fleet[s.vehicle]||fleet[2];
})();
