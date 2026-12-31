// JR 登戸・街→駅→車内→街。起点を一度置いた後はフレームごとの移動キーと視線だけを操作。
// node native031/test/walk.cjs [--video] [--fast] [--port=8931] [--name=walk] [--routes=jr,west,north,shuku]
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright');
const arg = (name, fallback) => process.argv.find(a => a.startsWith('--' + name + '='))?.split('=')[1] || fallback;
const fast = process.argv.includes('--fast'), video = process.argv.includes('--video');
const name = arg('name', 'walk');
if (!/^walk[a-zA-Z0-9_-]*$/.test(name)) throw Error('Output name must begin with walk');
const dir = path.resolve(__dirname, '../../work/native031', name);
fs.mkdirSync(dir, {recursive:true});
const routes=arg('routes','jr').split(',');
if (routes.some(r=>!['jr','west','north','shuku'].includes(r))) throw Error('Unknown walk route');
const origin = 'http://127.0.0.1:' + Number(arg('port', '8931'));
async function journey({ fast, routeName }) {
  const { walker:w, cabin, turnstiles, escalators, current, platformAt } = window.RC031;
  const {lines,route} = routeName==='north' ? window.RC031.rides.find(r=>r.id==='odakyu') : window.RC031;
  const station = routeName==='north' ? lines.stations.find(t=>t.name==='向ヶ丘遊園') : routeName==='shuku' ? lines.stations.find(t=>t.name==='宿河原') : window.RC031.noborito;
  const m = station.middle, p = station.platforms[0];
  // app/stations.js と同じ曲線座標。逆算も線形補間した距離程で照合する。
  const point = (u,v,y=0) => {
    const s=m+v, q=route.at(s), a=route.angle(s);
    return {x:q.x+Math.cos(a)*u, y:q.g+y, z:q.z-Math.sin(a)*u};
  };
  const local = ({x,y,z}) => {
    let s=m, a, q;
    for (let i=0;i<4;i++) {
      a=route.angle(s); q=route.at(s);
      s+=(x-q.x)*Math.sin(a)+(z-q.z)*Math.cos(a);
    }
    return {u:(x-q.x)*Math.cos(a)-(z-q.z)*Math.sin(a), v:s-m, h:y-q.g};
  };
  const center = v => (lines.edge(p.left,m+v)+lines.edge(p.right,m+v))/2;
  const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  const round = n => Math.round(n*1000)/1000;
  const requireThat = (condition, text) => { if (!condition) throw Error(text) };
  const step = () => new Promise(requestAnimationFrame);
  const trail=[], events=[], checks={};
  const start=performance.now(), initial=w.at.clone();
  let stage='', frames=0, total=0, maxFrameMove=0, maxFrameHeight=0, gate=null, prior=initial.clone();
  function mark(value) {
    stage=value;
    const {u,v,h}=local(w.at);
    const rec={stage, t:round((performance.now()-start)/1e3), u:round(u),v:round(v),h:round(h)};
    events.push(rec); console.log('walk', JSON.stringify(rec));
  }
  function keys(walk=false, run=false) {
    w.key('KeyW',walk); w.key('ShiftLeft',run);
  }
  async function tick() {
    await step();
    const pos=w.at, {u,v,h}=local(pos), run=current(), d=dist(prior,pos);
    const ride=w.ride, moving=!!escalators.under(pos), t=(performance.now()-start)/1000;
    total+=d; maxFrameMove=Math.max(maxFrameMove,d); maxFrameHeight=Math.max(maxFrameHeight,Math.abs(prior.y-pos.y));
    prior.copy(pos); frames++;
    if (t>360) throw Error('route time limit');
    requireThat(w.on && run.view==='walk' && !run.busy && run.grade===0, 'lost native walk or detail level');
    requireThat(d<.91 && maxFrameHeight<.85,'discontinuous motion');
    if (gate?.open && gate.turn>.9) checks[stage]=true;
    if (gate?.used && !gate.open && gate.turn===0 && !gate.pass[gate.end]) checks.denied=true;
    trail.push([round(t),round(pos.x),round(pos.y),round(pos.z),round(u),round(v),round(h),
                +w.keys.has('KeyW'),+w.keys.has('ShiftLeft'),+w.grounded,+moving,round(gate?.turn||0),
                round(run.doorWidth),ride?.car??-1,round(w.yaw),round(w.pitch)]);
  }
  async function pause(ms) {
    keys(); const until=performance.now()+ms;
    do {await tick()} while(performance.now()<until);
  }
  const angle = target => Math.atan2(target.x-w.at.x, target.z-w.at.z);
  const delta = target => Math.atan2(Math.sin(angle(target)-w.yaw),Math.cos(angle(target)-w.yaw));
  async function go(label,target,{pitch=.12, level, passive=false, sprint=true}={}) {
    mark(label);
    keys();
    let prev=performance.now(), best=Infinity, progress=prev, hold=false;
    while (true) {
      const now=performance.now(), dt=Math.max(.005,Math.min(.1,(now-prev)/1000));
      prev=now;
      const d=dist(target,w.at), gap=delta(target), turn=(fast?8:2.6)*dt;
      if (d < .18) break;
      if (d < best-.05) {best=d; progress=now}
      if (now-progress>3300) throw Error(label+' blocked at '+JSON.stringify(local(w.at))+' d='+d);
      w.pitch+=Math.max(-dt,Math.min(dt,pitch-w.pitch));
      w.yaw+=Math.max(-turn,Math.min(turn,gap));
      const forward=Math.abs(gap)<.12;
      keys(forward,forward && sprint && d>(fast?1.5:6));
      if (passive && !hold && escalators.under(w.at) && local(w.at).v<-7 && local(w.at).v>-13) {
        // 駆動を歩行や惰性と区別する。キー解放から 0.6 秒後の移動量を検査。
        await pause(600); const before=w.at.clone();
        await pause(fast?1300:2400); const moved=dist(before,w.at), rise=w.at.y-before.y;
        checks[label+'Carry']={horizontal:round(moved), rise:round(rise)};
        requireThat(moved>.22 && Math.sign(rise)===passive && Math.abs(rise)>.10,'escalator drift '+moved+' '+rise);
        hold=true; progress=prev=performance.now();
      }
      await tick();
    }
    keys();
    if (passive) requireThat(hold,'escalator not detected');
    if (level!=null) requireThat(Math.abs(local(w.at).h-level)<.55, label+' floor mismatch');
  }
  const walk = (label,u,v,opts) => go(label,point(u,v),opts);
  function lane(dir) {
    const list=[];
    for (const l of turnstiles.lanes.values()) {
      const [a,b]=l.ends.map(local), u=(a.u+b.u)/2, v=(a.v+b.v)/2;
      if (routeName==='shuku') {
        if (Math.abs(u+17)>.7 || Math.abs(a.h+.5)>.45 || v<1.8 || v>10.65) continue;
        if (l.pass[(b.u-a.u)*dir>0 ? 0:1]) list.push({u,v,l,rank:Math.abs(v-5.5)});
      } else {
        if (Math.abs(v+17.7)>.7 || Math.abs(a.h-6.4)>.45 || u<-8.8 || u>3.7) continue;
        if (l.pass[(b.v-a.v)*dir>0 ? 0:1]) list.push({u,v,l,rank:Math.abs(u+2.05)});
      }
    }
    list.sort((a,b)=>a.rank-b.rank);
    requireThat(list[0],'no available JR lane');
    return list[0];
  }
  async function pass(label,dir) {
    const {u,v,l}=lane(dir), shuku=routeName==='shuku';
    const level=shuku?-.5:6.4;
    const edge = side => shuku ? [side>0?-20.5:-13.7,v] : [u,side>0?-22.2:-13.4];
    await walk(label+'Line',...edge(dir),{level});
    gate=l;
    requireThat(!l.open && l.turn===0,'gate already open');
    await walk(label,...edge(-dir),{level,pitch:.2,sprint:false});
    requireThat(checks[label] && !l.open && !l.turn, 'gate did not complete opening and closing');
    gate=null;
  }
  try {
    mark('plaza'); await pause(fast?300:1400);
    if (routeName==='west') {
      // app/noborito-inside.js roadStairs (地上→中央口デッキ→地上)
      await walk('westStepsUp',-64.4,-60.02,{level:5,pitch:-.23,sprint:false});
      await walk('westLanding',-61.8,-60.02,{level:5});
      await walk('westTurn',-61.8,-57.6,{level:5});
      await walk('westBack',-61.8,-60.02,{level:5});
      await walk('westHead',-64.4,-60.02,{level:5});
      await walk('westStepsDown',-64.4,-45.8,{level:-.6,pitch:.43,sprint:false});
    } else if (routeName==='shuku') {
      // app/shukugawara.js の駅前舗装から実際の改札機を通り、短い階段で1番線へ。
      await walk('entryHall',-21.5,5.5,{level:-.5});
      await pass('entry',1);
      await walk('stairsFoot',-13.7,5.5,{level:-.5});
      await walk('shukuPlatform',-7.8,5.5,{level:1.1,pitch:-.12,sprint:false});
      await pause(500);
      requireThat(platformAt(window.RC031,w.at)?.t===station,'not on Shukugawara platform');
      await walk('stairsBack',-13.7,5.5,{level:-.5,pitch:.35,sprint:false});
      await pass('exit',-1);
      await walk('returnPlaza',-31,5.5,{level:-.55});
    } else if (routeName==='north') {
      // app/yuen.js の反転後の北口、階段下→跨線橋→北口の改札内。
      await walk('northUp',-22.15,13,{level:route.at(m+13).deck+6.75,pitch:-.23,sprint:false});
      await walk('northConcourse',-17,13,{level:route.at(m+13).deck+6.75});
      await walk('northHead',-22.15,13,{level:route.at(m+13).deck+6.75});
      await walk('northDown',-22.15,-8.1,{level:-.52,pitch:.42,sprint:false});
    } else {
      await walk('outsideUp',-24.24,-17.6,{level:6.4,passive:1,pitch:-.15,sprint:fast});
      await walk('deck',-24.24,-22.2,{level:6.4});
      await pass('entry',1);
      await walk('hall',-2.05,-2.4,{level:6.4});
      await walk('transfer',center(-4.54)-.755,-2.4,{level:6.4});
      await walk('insideDown',center(-18)-.755,-19.7,{level:1.1,passive:-1,pitch:.47,sprint:fast});
      requireThat(platformAt(current().line,w.at)?.t===station,'not on Noborito platform');
      await walk('platform',center(-24)-1.4,-24,{level:1.1,pitch:.08});
      const door=cabin.entrance(w.at.clone());
      requireThat(door && door.far<5 && current().arrived && current().doorWidth>.95,'no open doorway');
      const atDoor = x => cabin.toMap(door.car, w.at.clone().set(x*Math.sign(door.x),1.13,door.z));
      await go('doorway',atDoor(3.1),{sprint:false,level:1.1});
      await go('boarding',atDoor(.7),{sprint:false,pitch:.04});
      requireThat(w.ride?.car===door.car && current().auto.on,'boarding missing');
      checks.boarded={car:door.car,z:round(w.ride.at.z), auto:current().auto.on};
      await pause(fast?300:900);
      await go('alighting',atDoor(3.45),{sprint:false,pitch:.12});
      requireThat(!w.ride && !current().auto.on && platformAt(current().line,w.at)?.t===station,'alighting missing');
      await walk('returnPlatform',center(-18)+.755,-19.9,{level:1.1});
      await walk('insideUp',center(-4.54)+.755,-2.4,{level:6.4,passive:1,pitch:-.2,sprint:fast});
      await walk('returnHall',-2.05,-2.4,{level:6.4});
      await pass('exit',-1);
      await walk('returnDeck',-22.4,-22.2,{level:6.4});
      await walk('stairsDown',-22.4,5.8,{level:-.6,pitch:.42,sprint:false});
      await walk('returnPlaza',-24.24,7,{level:-.6,pitch:.12});
    }
    await pause(fast?300:1000);
    requireThat(dist(w.at,initial)<.4,'missed initial point');
    mark('complete');
  } catch(err) {
    checks.error=err.message; mark('failure-'+stage); keys();
  } finally {keys()}
  return {routeName,events,checks,success:stage==='complete',fast,frames,distance:round(total),maxFrameMove:round(maxFrameMove),
    maxFrameHeight:round(maxFrameHeight),fields:'sec x y z u v h W Shift grounded escalator gateTurn doorWidth car yaw pitch'.split(' '),trail};
}

async function main(){
  const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-background-timer-throttling']});
  try {
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
    const errors=[], external=[];
    await page.route('**/*', r=>{
      if (r.request().url().startsWith(origin+'/')) return r.continue();
      external.push(r.request().url()); return r.abort();
    });
    page.on('pageerror', e=>{errors.push(e.message);console.error(e.message)});
    page.on('console', m=>{if (m.text().startsWith('walk ') || m.type()==='error') console.log(m.text())});
    page.on('response', r=>{if (r.status()>=400) console.log('Failed',r.url())});
    await page.goto(origin+'/?test=1',{waitUntil:'domcontentloaded',timeout:240000});
    await page.waitForFunction(()=> window.RC031 && !window.RC031.current().busy,null,{timeout:180000});
    let movie;
    const sequence=process.argv.includes('--sequence')
    let frames, timeline
    if(sequence)await page.exposeFunction('saveShot',(t,jpeg)=>{
      const id=timeline.length
      fs.writeFileSync(path.join(frames,id+'.jpg'),Buffer.from(jpeg,'base64'))
      timeline.push(t)
    })
    if (video) await page.exposeFunction('appendPart',base64=>fs.appendFileSync(movie,Buffer.from(base64,'base64')));
    for (const routeName of routes) {
      const out = f => path.join(dir,(routeName==='jr'?'':routeName+'-')+f);
      const setup=await page.evaluate(async(routeName)=>{
        const {walker:w,renderer,noborito,turnstiles,cabin,startWalk,current}=window.RC031;
        await startWalk();
        const north=routeName==='north', shuku=routeName==='shuku';
        const {route,lines} = north ? window.RC031.rides.find(r=>r.id==='odakyu') : window.RC031;
        const station = north ? lines.stations.find(t=>t.name==='向ヶ丘遊園') : shuku ? lines.stations.find(t=>t.name==='宿河原') : noborito;
        const [u,v]= north ? [-22.15,-8.1] : shuku ? [-31,5.5] : routeName==='west' ? [-64.4,-45.8] : [-24.24,7];
        const s=station.middle+v, q=route.at(s), a=route.angle(s);
        if (!w.on || (routeName==='jr' && current().way!==1) || !cabin.ready) throw Error('Native walking or train unavailable');
        // 開始前に一度だけ駅前に立つ。カメラのズームはマウスホイールと同じ範囲。
        w.far=.35;
        w.place(q.x+Math.cos(a)*u,q.g-.42,q.z-Math.sin(a)*u,a+(north?0:shuku?Math.PI/2:Math.PI));
        const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
        return {browser:navigator.userAgent,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
          size:[gl.drawingBufferWidth,gl.drawingBufferHeight],gates:turnstiles.lanes.size,grade:current().grade,
          station:station.name,doors:current().doors.phase,position:w.at.toArray()};
      },routeName);
      console.log(setup);
      await page.waitForTimeout(['north','shuku'].includes(routeName)?7500:1600);
      if (routeName==='shuku') {
        // 遠方の駅は組み立てに時間がかかる。宿河原の改札の生成を確認して開始する。
        await page.waitForFunction(()=>{
          const {turnstiles,walker}=window.RC031;
          return [...turnstiles.lanes.values()].some(l=>l.ends[0].distanceTo(walker.at)<21);
        },null,{timeout:60000});
      }
      if(video) {
        movie=out('roundtrip.webm');
        fs.writeFileSync(movie,'');
        await page.evaluate(()=>{
          const stream=window.RC031.renderer.domElement.captureStream(24);
          const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6500000});
          let parts=Promise.resolve();
          recorder.ondataavailable=({data})=>{parts=parts.then(()=>new Promise((resolve,reject)=>{
            const reader=new FileReader(); reader.onload=()=>window.appendPart(reader.result.split(',')[1]).then(resolve,reject);
            reader.onerror=reject; reader.readAsDataURL(data);
          }))};
          window.finishCapture=()=>new Promise((resolve,reject)=>{
            recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());parts.then(resolve,reject)};
            recorder.stop();
          });
          recorder.start(1000);
        });
      }
    if(sequence&&routeName==='jr'){
      frames=out('frames')
      fs.mkdirSync(frames,{recursive:true})
      timeline=[]
      await page.evaluate(()=>{
        const {renderer,post}=RC031
        const prev=post.render
        let pending=Promise.resolve(),next=0,occupied=false
        post.render=function(...args){
          prev.apply(this,args)
          const t=performance.now()
          if(occupied||t<next)return
          next=t+90;occupied=true
          pending=window.saveShot(t,renderer.domElement.toDataURL('image/jpeg',.86).split(',')[1]).finally(()=>occupied=false)
        }
        window.endShots=()=>{post.render=prev;return pending}
      })
    }
    const results=await page.evaluate(journey,{fast,routeName});
    if(sequence&&routeName==='jr'){
      await page.evaluate(()=>window.endShots())
      fs.writeFileSync(path.join(frames,'frames.txt'),timeline.map((t,i)=>"file '"+i+".jpg'\nduration "+(((timeline[i+1]||t+100)-t)/1000).toFixed(6)).join('\n')+'\n')
    }
      if(video) await page.evaluate(()=>window.finishCapture());
      await page.screenshot({path:out('end.png')});
      fs.writeFileSync(out('trace.json'), JSON.stringify({setup,errors,external,...results}));
      const {trail,...report}=results;
      fs.writeFileSync(out('report.json'), JSON.stringify({setup,errors,external,...report},null,2)+'\n');
      console.log({success:results.success,checks:results.checks,distance:results.distance,maxFrameMove:results.maxFrameMove});
      if(!results.success || external.length || errors.length) process.exitCode=1;
    }
  } finally { await browser.close() }
}
main().catch(e=>{console.error(e);process.exitCode=1});
