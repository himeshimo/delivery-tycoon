import * as T from 'three'
export const inkMap={value:null}
export const inkShader=`
  uniform highp sampler2D rcInk;
  float rcPaint(vec2 p,float base){
    const vec2 texel=1.0/vec2(4096.00000000,2856.00000000);
    vec2 dx=dFdx(p),dy=dFdy(p);
    // Fade the new coverage at extreme minification to avoid cross-tile bleed.
    float footprint=max(length(dx),length(dy))*24.0;
    float initial=base;
    float grad=min(1.0,10.0/max(footprint,.01));
    dx*=grad; dy*=grad;
    #ifdef DECK

      {
        vec2 q = p - vec2(-9374.39895805,-7610.99749392);
        if(max(abs(q.x),abs(q.y)) < 63.95545) {
          mat2 xf=mat2(vec2(18.17292553,15.67624884), vec2(-15.67624884,18.17292553));
          vec2 localUV=xf*q;
          if(all(lessThan(abs(localUV),vec2(1476.00000000,276.00000000)))) {
            vec2 a=textureGrad(rcInk,(localUV+vec2(1484.00000000,2572.00000000))*texel,(xf*dx)*texel,(xf*dy)*texel).rg;
            base=base*(1.0-a.r)+a.g;
          }
        }
      }
      {
        vec2 q = p - vec2(-9702.55369937,-7336.67926804);
        if(max(abs(q.x),abs(q.y)) < 21.19420) {
          mat2 xf=mat2(vec2(18.01543971,15.85698370), vec2(-15.85698370,18.01543971));
          vec2 localUV=xf*q;
          if(all(lessThan(abs(localUV),vec2(456.00000000,132.00000000)))) {
            vec2 a=textureGrad(rcInk,(localUV+vec2(2712.00000000,140.00000000))*texel,(xf*dx)*texel,(xf*dy)*texel).rg;
            base=base*(1.0-a.r)+a.g;
          }
        }
      }
      {
        vec2 q = p - vec2(-7118.15886582,-6380.25180702);
        if(max(abs(q.x),abs(q.y)) < 11.07748) {
          mat2 xf=mat2(vec2(22.85529531,7.32362454), vec2(-7.32362454,22.85529531));
          vec2 localUV=xf*q;
          if(all(lessThan(abs(localUV),vec2(192.00000000,128.00000000)))) {
            vec2 a=textureGrad(rcInk,(localUV+vec2(3376.00000000,136.00000000))*texel,(xf*dx)*texel,(xf*dy)*texel).rg;
            base=base*(1.0-a.r)+a.g;
          }
        }
      }
    #else

      {
        vec2 q = p - vec2(-7089.41490514,-6394.48278548);
        if(max(abs(q.x),abs(q.y)) < 44.30416) {
          mat2 xf=mat2(vec2(22.03726171,-9.50574017), vec2(9.50574017,22.03726171));
          vec2 localUV=xf*q;
          if(all(lessThan(abs(localUV),vec2(832.00000000,604.00000000)))) {
            vec2 a=textureGrad(rcInk,(localUV+vec2(840.00000000,612.00000000))*texel,(xf*dx)*texel,(xf*dy)*texel).rg;
            base=base*(1.0-a.r)+a.g;
          }
        }
      }
      {
        vec2 q = p - vec2(-9775.55450480,-7274.49565361);
        if(max(abs(q.x),abs(q.y)) < 83.37195) {
          mat2 xf=mat2(vec2(18.17292553,15.67624884), vec2(-15.67624884,18.17292553));
          vec2 localUV=xf*q;
          if(all(lessThan(abs(localUV),vec2(1896.00000000,524.00000000)))) {
            vec2 a=textureGrad(rcInk,(localUV+vec2(1904.00000000,1756.00000000))*texel,(xf*dx)*texel,(xf*dy)*texel).rg;
            base=base*(1.0-a.r)+a.g;
          }
        }
      }
      {
        vec2 q = p - vec2(-9325.70047284,-7653.05791289);
        if(max(abs(q.x),abs(q.y)) < 14.58206) {
          mat2 xf=mat2(vec2(15.67624884,-18.17292553), vec2(18.17292553,15.67624884));
          vec2 localUV=xf*q;
          if(all(lessThan(abs(localUV),vec2(276.00000000,152.00000000)))) {
            vec2 a=textureGrad(rcInk,(localUV+vec2(1964.00000000,160.00000000))*texel,(xf*dx)*texel,(xf*dy)*texel).rg;
            base=base*(1.0-a.r)+a.g;
          }
        }
      }
    #endif
    return mix(base,initial,smoothstep(15.0,28.0,footprint));
  }`
export function installInk(bytes){
  if(bytes.byteLength!==23396352)throw Error('Wrong road marking atlas')
  const ink=new T.DataTexture(new Uint8Array(bytes),4096,2856,T.RGFormat)
  ink.generateMipmaps=true
  ink.magFilter=T.LinearFilter
  ink.minFilter=T.LinearMipmapLinearFilter
  ink.anisotropy=4
  ink.needsUpdate=true
  inkMap.value?.dispose()
  inkMap.value=ink
}
