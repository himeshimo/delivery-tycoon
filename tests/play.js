'use strict';
// A terminal test adapter for exercising the actual distribution's click handlers.
const {get,getText,click,step,save}=require('./controls.js')();
const input=require('node:readline').createInterface({input:process.stdin,output:process.stdout});
const show=()=>console.log(getText('time')+' '+getText('sales')+'\n'+getText('desk')+'\n'+getText('ticker')+
   (get('modal').open?'\n'+getText('mbody').slice(0,650):''));
show();
input.on('line',line=>{
 if(line==='exit'){input.close();return}
 try {
  for (const userInput of line.split(',')){
   const [key,val]=userInput.trim().split(' ');
   if(key==='step')step(Number(val)||1);
   else if(key.startsWith('#'))get(key.slice(1)).value=val;
   else if(key==='state')console.log(save().mode,save().session);
   else click(key,val);
  }
 }catch(err){console.log(err.message.slice(0,150))}
 show();
});
