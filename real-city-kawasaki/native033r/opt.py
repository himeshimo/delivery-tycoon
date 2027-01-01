"""Patch the private renderer in isolation. Anchors must match the pinned r170 build."""
from pathlib import Path
import shutil
HERE=Path(__file__).resolve().parent
BASE=HERE.parent/'work/native033/fused'
def once(text,before,after):
    if text.count(before)!=1:raise ValueError('0.3.3-R renderer anchor changed: '+before[:80])
    return text.replace(before,after)
def save(f,s):
    f.write_text(s,encoding='utf8',newline='\n')

def apply(d):
    app=Path(d)/'app'
    main=app/'main.js'
    engine=Path(d)/'vendor/three.module.js'
    source=app/'visibility.js'
    m="import {install as rcInstallOpt} from './opt.mjs';\n"+main.read_text('utf8')
    m=once(m,'scene.add(world);',"scene.add(world);\nrcInstallOpt(THREE,renderer,world,location.search);")
    v=source.read_text('utf8')
    v=once(v,'function upload(a,n,ids,send){',"""function upload(a,n,ids,send,records){
    if(renderer.rcReuse && renderer.rcReuse(a,ids,n,records.get(a)))return""")
    v=once(v,'(camera,obj,geometry,drawCount,send)=>','(camera,obj,geometry,drawCount,send,records)=>')
    if v.count(',kept,send)')!=3:raise ValueError('Instance attributes changed')
    v=v.replace(',kept,send)',',kept,send,records)')
    e=engine.read_text('utf8')
    e=once(e,'a => attributes.update(a,_gl.ARRAY_BUFFER)) : object.count;',
             'a => attributes.update(a,_gl.ARRAY_BUFFER), attributes) : object.count;')
    # Scope this optimization to the city only during WebGLRenderer.render. Explicit
    # updates used for collision, riding, animation and camera placement still traverse.
    e=once(e,'updateMatrixWorld( force ) {\n\n\t\tif ( this.matrixAutoUpdate )',
             'updateMatrixWorld( force, rcScope ) {\n\n\t\tif ( this.matrixAutoUpdate )')
    e=once(e,'child.updateMatrixWorld( force );',"""if (rcScope && child.visible === false && this !== rcScope.world.parent &&
                (child.isGroup || (child.isMesh && !child.isSkinnedMesh)) &&
                child.updateMatrixWorld === Object3D.prototype.updateMatrixWorld) {
                child.matrixWorldNeedsUpdate = true;
                rcScope.stats.hidden++;
                continue;
            }
            child.updateMatrixWorld( force, rcScope && (this !== rcScope.world.parent || child === rcScope.world) ? rcScope : undefined );""")
    e=once(e,'if ( scene.matrixWorldAutoUpdate === true ) scene.updateMatrixWorld();',"""const rcScope = this.rcScope && scene === this.rcScope.world.parent ? this.rcScope : undefined;
            if (this.rcRanges && scene.isScene) this.rcRanges.reset();
            if ( scene.matrixWorldAutoUpdate === true ) scene.updateMatrixWorld(undefined,rcScope);""")
    # Frustum selection precedes material and VAO setup. No global drawRange change.
    anchor='if ( scene === null ) scene = _emptyScene;'
    e=once(e,anchor,"""const rcSpan = this.rcRanges && this.rcRanges(camera,object,geometry,material,group);
            if (rcSpan && rcSpan.length === 0) return;
            """+anchor)
    e=once(e,'renderer.render( drawStart, drawCount );',"""if (!rcSpan) renderer.render( drawStart, drawCount );
                else if (rcSpan.length === 1) renderer.render(rcSpan.starts[0]/rcSpan.unit,rcSpan.counts[0]);
                else renderer.renderMultiDraw(rcSpan.starts,rcSpan.counts,rcSpan.length);""")
    save(main,m)
    save(source,v)
    save(engine,e)
    shutil.copyfile(HERE/'opt.mjs',app/'opt.mjs')

if __name__=='__main__':
    import subprocess
    d=BASE.parent.parent/'native033r/opt'
    for rel in ['vendor/three.module.js','app/visibility.js','app/main.js']:
        (d/rel).parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(BASE/rel,d/rel)
    apply(d)
    for rel in ['vendor/three.module.js','app/visibility.js','app/main.js','app/opt.mjs']:
        subprocess.run(['node','--input-type=module','--check'],input=(d/rel).read_bytes(),check=True)
    subprocess.run(['node',str(HERE/'opt-test.mjs')],check=True)
