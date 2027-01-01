'use strict';
(async()=>{
  const images={};
  await Promise.all(Object.entries(window.TransitCabTextureData).map(async ([name,url])=>{
    const image=new Image();image.src=url;await image.decode();images[name]=image;
  }));
  window.TransitCabImages=images;
  const script=document.createElement('script');script.src='transit/library.js';document.body.appendChild(script);
})().catch(error=>{document.querySelector('#note').textContent='運転席素材を読み込めませんでした。 '+error.message});
