async function elevation(log){
 const tiles=new Map, records=[], n=257, a=[], rect=[139.5685,35.6160], step=8, scale=[90596,110950];
 const at=(x,y,z)=>[(180+rect[0]+x/scale[0])/360*2**z*256-.5,(1-Math.asinh(Math.tan((rect[1]+y/scale[1])*Math.PI/180))/Math.PI)*2**(z-1)*256-.5];
 async function load(name,z){
  let [left,top]=at(-1024,1024,z),[right,bottom]=at(1024,-1024,z);
  for(let i=left>>8;i<=(right+1)>>8;i++)for(let j=top>>8;j<=(bottom+1)>>8;j++){
   let key=[name,z,i,j].join('/'),url='https://cyberjapandata.gsi.go.jp/xyz/'+key+'.png';
   try{
    let res=await fetch(url,{signal:AbortSignal.timeout(14000)});if(!res.ok)throw Error(res.status);
    let blob=await res.blob(),bmp=await createImageBitmap(blob,{colorSpaceConversion:'none'}),c=document.createElement('canvas');c.width=c.height=256;
    let ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);bmp.close();tiles.set(key,ctx.getImageData(0,0,256,256).data);
    records.push({url,bytes:blob.size});log(key+'  '+blob.size+' bytes')
   }catch(e){log(key+' '+e.message)}
  }
 }
 function point(x,y,name,z){
  let [u,v]=at(x,y,z),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  function pix(i,j){const t=tiles.get([name,z,i>>8,j>>8].join('/'));if(!t)return NaN;
   let k=4*((j%256)*256+i%256),h=(t[k]<<16)+(t[k+1]<<8)+t[k+2];return h===8388608||!t[k+3]?NaN:(h>8388608?h-16777216:h)/100}
  return (pix(i,j)*(1-a)+pix(i+1,j)*a)*(1-b)+(pix(i,j+1)*(1-a)+pix(i+1,j+1)*a)*b
 }
 const used={};let missing=n*n;
 for(const [name,z] of [['dem5a_png',15],['dem_png',14]]){
  await load(name,z);used[name]=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let k=j*n+i;if(a[k]!=null)continue;
   let h=point(i*step-1024,j*step-1024,name,z);
   a[k]=isFinite(h)?Math.round(h*100)/100:null;if(a[k]!=null){missing--;used[name]++}
  }
  if(!missing)break
 }
 if(missing)throw Error('標高欠損 '+missing+' 地点。再取得が必要です。');
 log('完了 '+Math.min(...a)+' 〜 '+Math.max(...a)+' m');
 return {origin:rect,scale,n,step,heights:a,records,used,date:new Date().toISOString(),source:'国土地理院 地理院タイル（標高タイル）を加工して作成 https://maps.gsi.go.jp/development/ichiran.html'}
}
