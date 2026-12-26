'use strict';
/* Standalone entrypoint integration test. Runs the code embedded in the offline HTML
 * against a minimal, in-memory event target, clock and storage. No browser or network.
 * Optional native Canvas backend: provide @napi-rs/canvas on NODE_PATH and pass --paint.
 */
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'),assert=require('node:assert/strict');
function pageAt(version){return fs.readFileSync(path.join(__dirname,version<7?'../reference/DeliveryTycoon-0.'+version+'/dist/index.html':'../dist/index.html'),'utf8')}
const paint=process.argv.includes('--paint');
const native=paint?require('@napi-rs/canvas'):null;
const locals=new Map();
function harness(intro=false,config={tempo:'fast',recap:false}){
 const page=config.release72?fs.readFileSync(path.join(__dirname,'../reference/DeliveryTycoon-0.7.2/dist/index.html'),'utf8'):pageAt(config.version||7);
 let code=page.split('<script>')[1].split('</script>')[0];
 if(config.seed)code=code.replace('s=G.create(C.seed,true)','s=G.create('+config.seed+',true)');
 if(config.observe)code=code.replace('function draw(){','globalThis.readState=()=>({s,speed});function draw(){');
 if(config.fresh)locals.clear();
 const prefix='tycoon.aonagi.0'+((config.version||7)===7?(config.release72?'72':'73'):config.version)+'.';if(config.tempo)locals.set(prefix+'tempo',config.tempo);
 if(config.recap===false&&!locals.has(prefix+'options'))locals.set(prefix+'options',JSON.stringify({recap:false}));
 const entries={},handlers={};let advance,now=0;
 function element(id){
  const o=id==='city'&&paint?native.createCanvas(900,600):{};
  return Object.assign(o,{
   innerHTML:'',style:{},value:'',addEventListener(name,f){handlers[id+':'+name]=f},
   showModal(){this.open=true},close(){this.open=false}, appendChild(){}, append(){},
   getBoundingClientRect(){return {width:900,height:600,left:0,top:0}}
  });
 }
 for(const [,id] of page.matchAll(/id="([^"]+)"/g))entries[id]=element(id);
 const get=id=>entries[id]??=element(id);
 const env={performance:{now:()=>now},document:{...element('doc'),getElementById:get,
  createElement:n=>paint&&n==='canvas'?native.createCanvas(1,1):element(n),hidden:false,body:element('body')},
  localStorage:{setItem:(k,v)=>locals.set(k,v),getItem:k=>locals.get(k)||null},
  setInterval:f=>advance=f,clearTimeout(){},setTimeout(){},ResizeObserver:class{observe(){}},confirm:()=>true,
  window:{...element('window'),devicePixelRatio:1}, console};
 vm.createContext(env);
 vm.runInContext(paint?code:code.replace('const city=D.city.mount','D.city.mount=()=>({draw(){},reset(){}});const city=D.city.mount'),env);
 const getText=id=>get(id).innerHTML.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
 function click(a,v){
  const at=get('modal').open?['mhead','mbody']:['time','nav','sales','apps72','atlas','meters','pace','tools','sideinfo','desk','ticker','zone','risk','back','market','routes','bid','journey','quests'];
  const tags=at.flatMap(k=>get(k).innerHTML.match(/<button [^>]*>/g)||[]);
  const match=tags.find(t=>t.includes('data-act="'+a+'"')&&(v==null||t.includes('data-v="'+v+'"'))&&!t.includes('disabled'));
  assert.ok(match,'missing button '+a+' '+(v??'')+' in '+at.map(getText).join(' ').slice(0,700));
  const dataset={act:a,v:match.match(/data-v="([^"]*)"/)?.[1]};
  handlers['doc:click']({target:{closest:()=>({dataset})}});
  for(const k of ['desk','time','sales','sideinfo','mbody','risk','back','market','routes','bid','journey','quests','meters'])assert.doesNotMatch(getText(k),/undefined|NaN|Infinity/);
 }
 const save=()=>env.DT.game.decode(locals.get('tycoon.aonagi.0'+((config.version||7)===7?(config.release72?'72':'73'):config.version)+'.auto'));
 const step=(n=1)=>{for(let i=0;i<n;i++){now+=260;advance()}};
 if(!intro&&get('modal').className==='intro'){click('quest',1);click('start')}
 return {get,getText,click,step,save,handlers,env,locals,elapse(ms,run=true){now+=ms;if(run)advance()}};
}
module.exports=harness;
if(require.main===module){
let {get,getText,click,step,save,handlers,env}=harness();
function snapshot(label){
 console.log(label,getText('time'),getText('bid').slice(0,155));
 if(paint)fs.writeFileSync(path.join(__dirname,'../../test06-'+label+'.png'),get('city').toBuffer('image/png'));
}
snapshot('initial');
assert.match(getText('bid'),/稼働を開始/);
for(const key of ['apps','plan','shop','money','news','home','help','settings','report']){
 click('open',key);assert.ok(getText('mbody').length>60);
 if(key==='report')for(const p of ['day','week','month','all'])click('period',p);
 if(key==='settings'){click('open','dev');assert.match(getText('mbody'),/強制イベント/)}
 click('close');
}
click('layer','traffic');click('layer','plain');click('layer','demand');
click('depart');step(8);snapshot('offer');
assert.equal(save().mode,'idle');assert.ok(save().offer);
click('accept');snapshot('delivery');
assert.ok(save().job);
click('open','settings');click('save',1);assert.match(getText('mbody'),/配達中/);
function finishFirst(){
 click('skip');
 if(save().prompt){assert.equal(save().prompt,'incident');click('resolve','wait')}else assert.ok(save().job||save().trips[0]?.paid);
 for(let i=0;i<7&&save().job;i++){
  if(save().offer)click('reject');
  else if(save().prompt)click('resolve','wait');
  else click('skip');
 }
}
click('close');finishFirst();snapshot('paid');
assert.ok(save().history[0].gross>0);
const income=save().history[0].gross;
click('open','settings');click('load',1);assert.equal(save().history[0].gross,0);
finishFirst();assert.equal(save().history[0].gross,income);
click('open','break');click('nap',30);click('finishActivity');
assert.equal(save().lastNap,true);
click('open','returnPlan');click('backPlan','direct');for(let j=0;j<12&&save().mode==='return';j++)click('skip');
assert.equal(save().mode,'home');
click('open','shop');click('gear',0);click('close');assert.ok(save().gear.includes(0));
click('open','money');get('transfer').value='1000';click('cash',1);click('close');assert.equal(save().savings,21000);
click('open','home');click('hobby');click('finishActivity');click('open','home');get('picked').value='08:15';click('timepick','sleepMin');
assert.equal(save().day,1);assert.equal(save().minute,495);snapshot('next');
const again=harness();assert.equal(again.getText('time'),getText('time'));
assert.equal(again.getText('sales'),getText('sales'));
click('open','report');assert.match(getText('mbody'),/稼働履歴/);click('close');
click('open','settings');click('open','dev');get('devArea').value='5';click('force','rush');
click('depart');step(15);if(!save().offer)click('skip');
snapshot('rush');
console.log('PASS   standalone HTML, panel rendering, control events, suspended timer, sleep, purchases, resume, real-time & skip');


if(paint){
 const canvas=get('city');canvas.setPointerCapture=()=>{};
 click('reject');click('open','returnPlan');click('backPlan','direct');for(let j=0;j<12&&save().mode==='return';j++)click('skip');
 const pos={pointerId:1,clientX:548,clientY:105,button:0};
 handlers['city:pointerdown'](pos);handlers['city:pointerup'](pos);
 console.log(getText('zone'));
 assert.match(getText('zone'),/川見/);
 click('open','stores');assert.match(getText('mbody'),/川見餃子/);click('close');
 click('moveOnline');click('depart',2);click('skip');assert.equal(save().loc,22);
}
}
