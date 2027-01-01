// The heritage facade is generated in the same Builder as the native hall, before the z flip.
// The fitted wall carries only upper-floor trim. It adds no colliders to the entrance or stairs.
function rcGable(b, sign, front, middle, H, north) {
  const side = north ? -1 : 1;
  const height = north ? .79 : .83, anchor = north ? 4.277 : 5.14;
  const f = (u,v,h) => [front-side*v,H+(north?.88:0)+height*(h-anchor),middle+side*u];
  const box = (frame,u,v,h,w,d,l,color) => b.box(...frame(u,v,h),d,l*height,w,color);
  const beam = (a,c,w,color) => b.tube(a,c,w/2,color,6);
  const face = (color,p) => b.face("plain",side>0?p:[p[0],p[2],p[1]],[side,0,0],null,color);
  const glassFront = (frame,u,v,h,w,l,tint) => box(frame,u,v,h,w,.012,l,tint);
  const brown = 0x443933, nightglass = 0x283544;
  const {PI,cos,sin} = Math;
  // Source sections from the approved Kawasaki stations.js, checked by the packer.
  /*RC_WINDOWS*/
  if (north) {
    /*RC_NORTH*/
    // White bar behind the English line, leaving the dark letters clear of the plaster.
    box(f,.788,-.03,4.277-.286,1.949,.055,.139,0xfefdf4);
    box(f,.788,-.033,4.277-.312,1.954,.051,.026,0xaba99e);
    sign("rc:odNorth",4.186,4.186/7.42,...f(0,-.061,4.277),[-1,0],true);
  } else {
    const clock = panel(256,256,(g,W) => {
      /*RC_CLOCK*/
    }, {alphaTest:.32});
    sign(clock,1.33,1.33,...f(0,-.194,7.54),[1,0],true);
  }
}
function rcCanopyLetters(b, sign, far, eave, mid) {
  // Retain the continuous, exposed fixing rails. Fit them inside the native eave.
  const at = mid-4.25;
  for (const y of [.53,.798]) b.box(far-.01,eave+y,at,.064,.041,7.8,0x626268);
  for (let j=0;j<6;j++) {
    const z=at+(j-2.5)*1.351;
    b.box(far-.06,eave+.235,z,.06,.79,.028,0x666970);
    b.tube([far-.08,eave+.78,z],[far-.49,eave+.26,z],.024,0x666970,6);
  }
  sign("rc:odYuen",7.73,1.074,far+.074,eave+1.085,at,[1,0],true);
}
