"use strict";
module.exports=withLod=>{
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const T=require('../../src/vendor/three.min.js');
const exec=require('node:child_process').execFileSync;
const code=exec('python',['-B','-c','from vehicle20.road.pack import road_factory;import sys;sys.stdout.buffer.write(road_factory(PLACE).encode())'.replace('PLACE',withLod?'True':'False')],{cwd:root,maxBuffer:16*1024*1024}).toString();
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),measureText:()=>({width:23})},
 {get:(o,k)=>o[k]||(()=>ctx)});
const document={createElement:()=>({getContext:()=>ctx})};
const lib=new Function('THREE','document',code+'\nreturn RoadFactory')(T,document);
return {root,fs,assert,path,T,lib,document,RoadLOD:new Function("THREE","document",code+"\nreturn RoadLOD")(T,document)};
};
