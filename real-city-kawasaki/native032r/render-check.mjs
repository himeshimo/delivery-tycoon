import assert from 'node:assert/strict'
import {compileSet,preparePrograms,sequence} from './render-prep.mjs'
// Build definitions are host-specific. The preparation code never assumes
// station names, map bounds or even the presence of track.
const material={},geometry={attributes:{position:{itemSize:3}},morphAttributes:{}}
const mesh={isMesh:true,material,geometry}
const records=[mesh,{...mesh},{...mesh,isInstancedMesh:true},
  {...mesh,isInstancedMesh:true,instanceColor:{}},{...mesh,isSkinnedMesh:true},
  {...mesh,geometry:{...geometry,attributes:{...geometry.attributes,color:{itemSize:4}}}},
  {...mesh,material:{}},{...mesh,material:[material]},{...mesh,material:[material]},
  {...mesh,geometry:{...geometry,morphAttributes:{position:[{}]}}},{isLight:true}]
const scene={traverse:fn=>records.forEach(fn)}, camera={}
const batch=compileSet(scene)
assert.equal(batch.total,10)
assert.equal(batch.unique,9)
const unique=[]
batch.traverse(o=>unique.push(o))
assert.deepEqual(unique,records.filter((_,i)=>i!==1&&i!==10))
let current=123,times=0
const renderer={getRenderTarget:()=>current,setRenderTarget:t=>current=t,extensions:{has:()=>true},
  info:{programs:[{program:{},isReady:()=>++times>=2}]},getContext:()=>({isContextLost:()=>false}),
  compileAsync(group,c,target){
    assert.equal(target,scene);assert.equal(current,456);assert.equal(c,camera)
    assert.equal(group.unique,9)
    return Promise.resolve()
  }}
const info=await preparePrograms(renderer,scene,camera,456,'170')
assert.equal(info.extra,1);assert.equal(info.remaining,0)
assert.equal(current,123)
renderer.compileAsync=()=>{throw new Error('expected failure')}
await assert.rejects(()=>preparePrograms(renderer,scene,camera,456,'170'),/expected failure/)
assert.equal(current,123)
const log=[]
await sequence([async()=>log.push('first'),()=>log.push('second')])
assert.deepEqual(log,['first','second'])
console.log('PASS program variants, distinct materials, polling, target restoration and sequence')
