// Dry run using the local, modified r170 scene graph and real 0.3.3 road batches.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {installGrade,loadField} from '../native033/road-field.mjs'
const root=new URL('../work/',import.meta.url)
const text=n=>readFileSync(new URL(n,root),'utf8')
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const T=await import(url(text('native033r/opt/vendor/three.module.js')))
const {install,ranges}=await import(url(text('native033r/opt/app/opt.mjs')))
const {visibility}=await import(url(text('native033r/opt/app/visibility.js')))
const world=new T.Group(),scene=new T.Scene()
scene.add(world)
const hidden=new T.Group(),page=new T.Mesh(),other=new T.Mesh(),outside=new T.Mesh()
world.add(hidden,other);hidden.add(page);scene.add(outside)
page.position.x=5;other.position.x=1;outside.position.x=7
hidden.visible=false;outside.visible=false
const renderer={extensions:{has:()=>true}}
visibility(T,renderer);install(T,renderer,world,'')
scene.updateMatrixWorld(undefined,renderer.rcScope)
assert.equal(renderer.rcOpt.hidden,1)
assert.equal(page.matrixWorld.elements[12],0)
assert.equal(outside.matrixWorld.elements[12],7)
scene.updateMatrixWorld(true)
assert.equal(page.matrixWorld.elements[12],5)
page.position.x=8;hidden.visible=true;world.position.x=-3
scene.updateMatrixWorld(undefined,renderer.rcScope)
assert.equal(page.matrixWorld.elements[12],5)
assert.equal(other.matrixWorld.elements[12],-2)

const cam=new T.PerspectiveCamera(68,1600/901,.12,1800)
const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),12)
for(let i=0;i<12;i++){
  mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,i<6?-50:50))
  mesh.setColorAt(i,new T.Color(i*5000))
}
const records=new Map([[mesh.instanceMatrix,{version:0}],[mesh.instanceColor,{version:0}]])
let sent=0
function send(a){sent++;Object.assign(records.get(a),{version:a.version,first:a.array.slice(0,a.itemSize)})}
const select=()=>renderer.rcInstances(cam,mesh,mesh.geometry,2000,send,records)
assert.equal(select(),6);assert.equal(sent,2)
assert.equal(select(),6);assert.equal(sent,2)
assert.equal(records.get(mesh.instanceMatrix).first[14],-50)
cam.rotateY(Math.PI);cam.updateMatrixWorld()
assert.equal(select(),6);assert.equal(sent,4)
assert.equal(records.get(mesh.instanceMatrix).first[14],50)
assert.equal(mesh.instanceMatrix.array[14],-50)
mesh.instanceMatrix.needsUpdate=true
assert.equal(select(),6);assert.equal(sent,5)
records.set(mesh.instanceColor,{version:mesh.instanceColor.version})
assert.equal(select(),6);assert.equal(sent,6)
assert.equal(renderer.rcOpt.skipped,4)

const app='native033/fused/app/'
const {Terrain}=await import(url(text(app+'terrain.js').replace(/\.\/curve\.js[^"]+/,url(text(app+'curve.js')))))
const buf=(s,z)=>{let b=readFileSync(new URL(app+'data/'+s+'.bin',root));if(z)b=gunzipSync(b);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const t=new Terrain(JSON.parse(text(app+'data/terrain.json')),buf('terrain',true))
installGrade(t,buf('grades'),buf('network',true))
const layers=[],mat=new T.MeshStandardMaterial()
for(const _ of loadField(t,{road:mat,walk:mat},T,layers)){}
cam.position.set(-9092.98,21,-7230.35)
const sun=new T.OrthographicCamera(-280,280,280,-280,.1,1800)
sun.position.copy(cam.position).add(new T.Vector3(310,420,210))
sun.lookAt(cam.position);sun.updateMatrixWorld()
const v=new T.Vector3(),fr=new T.Frustum(),proj=new T.Matrix4()
for(const multi of [false,true]){
  const stats={built:0,omitted:0,tested:0,trimmed:0}
  const choose=ranges(T,multi,stats)
  let seen=0,kept=0,batches=0
  for(let pass=0;pass<5;pass++){
    const camera=pass===4?sun:cam
    cam.rotation.set(.1,.851+pass*Math.PI*.5,0,'YXZ')
    cam.updateMatrixWorld()
    proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    fr.setFromProjectionMatrix(proj)
    for(const o of layers){
      if(!fr.intersectsObject(o))continue
      const g=o.geometry,a=g.index.array,p=g.attributes.position
      choose.reset()
      const seg=choose(camera,o,g,mat,null)
      seen+=a.length/3
      if(!seg)continue
      if(seg.length>1){assert(multi);batches++}
      let prev=0
      for(let j=0;j<=seg.length;j++){
        const end=j<seg.length?seg.starts[j]/seg.unit:a.length
        assert(end>=prev&&end<=a.length&&end%3===0)
        for(let k=prev;k<end;k+=3){
          // Independent triangle test, including triangles larger than the frustum.
          let beyond=false
          for(const plane of fr.planes){
            if(plane.distanceToPoint(v.fromBufferAttribute(p,a[k]))<0&&
              plane.distanceToPoint(v.fromBufferAttribute(p,a[k+1]))<0&&
              plane.distanceToPoint(v.fromBufferAttribute(p,a[k+2]))<0){beyond=true;break}
          }
          assert(beyond)
          kept++
        }
        if(j<seg.length)prev=end+seg.counts[j]
      }
    }
  }
  assert.equal(kept,stats.trimmed)
  assert(kept>0&&stats.omitted>0)
  console.log({multi,seen,batches,...stats})
}
const disabled={};install(T,disabled,world,'?noRanges&noReuse&noHidden')
assert(!disabled.rcRanges&&!disabled.rcReuse&&!disabled.rcScope)
console.log('PASS',layers.length,'road surface batches, parent visibility, explicit updates and instance versions')
