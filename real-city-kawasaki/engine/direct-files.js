// Private offline resource table. Resolve only explicitly packaged inputs.
const RCFiles=(()=>{
  const files=/*PAYLOAD*/{}, cache=new Map();
  const clean=name=>name.split('?')[0];
  function bytes(name){
    const item=files[clean(name)];
    if(!item)throw new Error('Missing railway asset: '+name);
    const raw=atob(item[1]),data=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
    return data;
  }
  function url(name){
    const key=clean(name);
    if(!cache.has(key)){
      const data=bytes(key);
      cache.set(key,URL.createObjectURL(new Blob([data],{type:files[key][0]})));
    }
    return cache.get(key);
  }
  const geo=name=>JSON.parse(new TextDecoder().decode(bytes('data/'+name+'.json')));
  const dataURL=name=>'data:'+files[name][0]+';base64,'+files[name][1];
  return {url,geo,bytes,dataURL};
})();
const originalFog03=THREE.ShaderChunk.fog_fragment;
