// The four adapters consume a common clock, visibility switch and sound budget.
const V20=window.V20=(()=>{
 const enabled=Studio20.enabled;
 const fleet=[Bus20,Rail20,Air20,Road20];
 const groups=[
  ['01　BUS','十勝バス','中扉で E → 着席後に B で降車予約 → 停車後に E で前扉へ。ほかの4地点は展示です。'],
  ['02　RAIL','根室本線','4駅に停車する試験編成。客室では E で着席・離席、右ドラッグで見渡し、Esc で最寄り駅に戻ります。'],
  ['03　AIR','とかち帯広空港','駐機中の機体と周回機を表示。搭乗口3の認証と川崎への移動は従来の徒歩ルートから。'],
  ['04　ROAD','道路車両','WASD で運転、C で降車・再乗車。追従／運転席は車種を選んだ後に切り替えます。']
 ];
 let time=0,last='',tab=0,selected='',timer=0,audioChoice=false;
 const riding=()=>enabled&&(Bus20.onboard()||Rail20.following());
 function leave(){
   if(!enabled)return;
   for(const m of fleet)m.leave?.();
   selected='';keys.clear()
 }
 function visit(id){
   if(!enabled)return false;
   const i=fleet.findIndex(m=>m.choices.some(row=>row[0]===id));
   if(i<0)return false;
   if(Hall16.active)Hall16.key('Escape');
   if(id!=='outside'){
     leave();Seats19R2.reset();Mobility17.stop();resetTourView();
     S.drive=S.run=false;
     if(i!==3)S.air=S.cab=false;
     Air18.resetTrip?.()
   }
   $('places').hidden=true;
   if(fleet[i].visit(id)===false)return false;
   tab=i;selected=id;
   fullRender=dirty=true;sync();return true
 }
 function hint(){
   if(!enabled||!$('vTray'))return;
   const rail=Rail20.following(),b=Bus20.status(),aboard=Bus20.onboard();
   const tray=$('vTray');
   tray.hidden=!b.near&&!aboard&&!rail;
   if(tray.hidden)return;
   let text,button='',stop='';
   if(rail){
     const a=Rail20.status();
     text='キハ261系　'+(a.speed>.05?'次は '+a.next:a.station)+'　'+round(a.speed*3.6)+' km/h　E 着席／通路';
     button='駅に戻る　Esc'
   }else if(b.near){
     text='1601　'+b.current+'　試験循環';
     button='中扉から乗る　E'
   }else if(b.passenger==='seated'){
     const exit=b.ready&&b.front>.96;
     text=(exit?b.current:'次は '+b.next)+'　'+(b.standing?'W / S で通路を移動':round(b.speed*3.6)+' km/h');
     button=exit?'前扉から降りる　E':b.standing?'着席　E':'席を立つ　E';
     if(!exit)stop=b.requested!==null?'つぎ とまります':'降車ボタン　B'
   }else text=b.passenger==='boarding'?'中扉から乗車中':'前扉から降車中';
   const key=text+button+stop;
   if(key===last)return;
   last=key;
   $('vTrip').textContent=text;$('vAct').textContent=button;$('vAct').hidden=!button;
   $('vBell').textContent=stop;$('vBell').hidden=!stop;$('vBell').disabled=b.requested!==null
 }
 function step(dt){
   if(!enabled)return;
   time+=dt;
   for(const m of fleet)m.step(dt,time);
   Studio20.mixAudio();
   if((timer-=dt)<=0){timer=.1;hint()}
 }
 function key(e){
   if(!enabled)return false;
   const k=e.code;
   if(k==='KeyT'){if(!e.repeat)$('vehicles').click();return true}
   if(Hall16.active)return false;
   if(Rail20.following()&&k==="KeyE"){if(!e.repeat)Rail20.action?.();return true}
   if(Rail20.following()&&/^(Key[WASDEVCG]|Escape|Arrow.*)$/.test(k)){leave();return true}
   if(k==='KeyE'&&(Bus20.onboard()||Bus20.stopSide())){
     if(!e.repeat)Bus20.action();return true
   }
   if(!Bus20.onboard())return false;
   if(k==='KeyB'&&!e.repeat)Bus20.request();
   if(k==='KeyW'||k==='KeyS')Bus20.held.add(k);
   if(k==='KeyC'||k==='KeyV'||k==='KeyG')notify('次の停留所を予約してから前扉で降りられます');
   return /^(Key[BWASDCVG]|Space|Arrow.*|Shift.*)$/.test(k)
 }
 function renderTab(i){
   tab=i;
   const t=$('vTabs'),grid=$('vGrid');
   t.replaceChildren();grid.replaceChildren();
   groups.forEach(([en,ja],k)=>{
     const btn=document.createElement('button');
     btn.innerHTML='<small>'+en+'</small>'+ja;
     btn.setAttribute('aria-pressed',k===i);btn.onclick=()=>renderTab(k);t.appendChild(btn)
   });
   for(const [id,label] of fleet[i].choices){
     const btn=document.createElement('button');
     btn.textContent=label;btn.dataset.vehicle=id;
     if(id===selected)btn.className='on';
     if(id==='outside')btn.disabled=!Road20.active();
     btn.onclick=()=>{
       if(!audioChoice&&Studio20.muted)Studio20.toggle();
       $('vMenu').close();visit(id)
     };
     grid.appendChild(btn)
   }
   $('vHow').textContent=groups[i][2];
   $('vSound').textContent=Studio20.muted?'車両音　オフ':'車両音　オン'
 }
 function install(){
   if(!enabled){$('vehicles').hidden=true;return}
   $on('vehicles',()=>{
     keys.clear();Bus20.held.clear();$('places').hidden=true;
     renderTab(tab);$('vMenu').showModal()
   });
   $on('vSound',()=>{audioChoice=true;Studio20.toggle();renderTab(tab)});
   dom.addEventListener('click',Bus20.push);
   $on('vBell',()=>{Bus20.request();$('vBell').blur()});
   $on('vAct',()=>{if(Rail20.following())leave();else Bus20.action();$('vAct').blur()});
   $('vMenu').onclose=()=>{$('vehicles').blur();dirty=true}
 }
 function start(){
   if(!enabled)return;
   const id=Studio20.params.get('vehicle');
   if(id)visit(id);
   step(0)
 }
 const status=()=>({bus:Bus20.status(),road:Road20.status(),rail:Rail20.status(),air:Air20.status(),
   audio:Studio20.played,loads:Studio20.allocations});
 return {visit,riding,step,start,install,leave,key,status}
})();
