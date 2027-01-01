from pathlib import Path
import sys,os,base64,json
os.chdir(Path(__file__).resolve().parent)
src=Path('src')
def read(name):return (src/name).read_text('utf8').lstrip('\ufeff')
def inline(js):return '<script>\n'+js.replace('</script','<\\/script')+'\n</script>\n'
html=read('index.html')
# r160 predates per-target resolveStencilBuffer. Nambu uses stencil only
# during drawing. Avoid the full multisample stencil copy on ANGLE/D3D11,
# while preserving the resolved depth texture used by Post and all other targets.
three=read('vendor/three.min.js')
blit='e.stencilBuffer&&(o|=t.STENCIL_BUFFER_BIT)'
if three.count(blit)!=1:raise ValueError('review r160 MSAA compatibility patch')
three=three.replace(blit,'e.stencilBuffer&&e.resolveStencilBuffer!==false&&(o|=t.STENCIL_BUFFER_BIT)')
# Kawasaki 0.3.2 native032/optimize.py, translated to r160's pinned minified
# WebGLRenderer.renderBufferDirect. Bind through the renderer's own attributes.
instances='else if(r.isInstancedMesh)_.renderInstances(d,f,r.count);'
if three.count(instances)!=1 or 'vt=new vr(Dt,ut)' not in three:
 raise ValueError('review r160 per-pass instancing')
three=three.replace(instances,'''else if(r.isInstancedMesh){
 const visible=this.rcInstances?this.rcInstances(t,r,n,f,a=>vt.update(a,Dt.ARRAY_BUFFER),vt):r.count;
 if(visible)_.renderInstances(d,f,visible);
}''')
# Kawasaki 0.3.3-R native033r/opt.py, 1cee5c6. Bind only at the pinned
# r160 draw and scene entry points. Leave the vendor distribution intact.
def bind(before,after):
 global three
 if three.count(before)!=1:raise ValueError('review r160 anchor '+before)
 three=three.replace(before,after)
bind('updateMatrixWorld(t){this.matrixAutoUpdate','updateMatrixWorld(t,rcScope){this.matrixAutoUpdate')
bind('!0!==i.matrixWorldAutoUpdate&&!0!==t||i.updateMatrixWorld(t)', '''if(!0!==i.matrixWorldAutoUpdate&&!0!==t)continue;
 if(rcScope && i.visible===false && this!==rcScope.world.parent &&
    (i.isGroup || (i.isMesh && !i.isSkinnedMesh)) &&
    i.updateMatrixWorld===jn.prototype.updateMatrixWorld){
   i.matrixWorldNeedsUpdate=true;
   rcScope.stats.hidden++;
   continue;
 }
 i.updateMatrixWorld(t,rcScope&&(this!==rcScope.world.parent||i===rcScope.world)?rcScope:undefined)''')
bind('!0===t.matrixWorldAutoUpdate&&t.updateMatrixWorld(),','''const rcScope=this.rcScope&&t===this.rcScope.world.parent?this.rcScope:undefined;
 if(this.rcRanges&&t.isScene)this.rcRanges.reset();
 !0===t.matrixWorldAutoUpdate&&t.updateMatrixWorld(undefined,rcScope),''')
bind('this.renderBufferDirect=function(t,e,n,i,r,s){','''this.renderBufferDirect=function(t,e,n,i,r,s){
 const rcSpan=this.rcRanges&&this.rcRanges(t,r,n,i,s);
 if(rcSpan&&rcSpan.length===0)return;
 ''')
bind('else _.render(d,f)},this.compile=', '''else if(!rcSpan)_.render(d,f);
 else if(rcSpan.length===1)_.render(rcSpan.starts[0]/rcSpan.unit,rcSpan.counts[0]);
 else _.renderMultiDraw(rcSpan.starts,rcSpan.counts,rcSpan.length)},this.compile=''')
js=inline('/*\n'+read('vendor/LICENSE-three.txt')+'\n*/\n'+three)
sys.dont_write_bytecode=True
from geo17.pack import load
layers,spec=load(src)
from vehicle20.pack import source
for script in source():js+=inline(script)
js+=inline('const Geography17='+json.dumps(spec,separators=(',',':'))+';')
for d,payload in layers.items():
 js+=inline('const '+d.upper()+'='+payload+';')
def encoded(name):
 return base64.b64encode((src/'fleet'/name).read_bytes()).decode('ascii')
fleet={'body':encoded('cars.bin'),'maps':[encoded(name) for name in ('cars.jpg','cars-look.jpg','cars-shade.jpg')]}
js+=inline('const FLEET_DATA='+json.dumps(fleet)+';')
stone=[base64.b64encode((src/'materials15'/(name+'.jpg')).read_bytes()).decode('ascii')
       for name in ('concrete','concrete-normal','ballast','ballast-normal')]
js+=inline('const STONE15='+json.dumps(stone)+';')
js+=inline('const TRACK17='+json.dumps([base64.b64encode((src/'railwater17'/(name+'.jpg')).read_bytes()).decode('ascii') for name in ('track','track-normal')])+';')
js+=inline("const MOBILITY_CONTACT17='data:image/jpeg;base64,"+base64.b64encode((src/'mobility17/contact.jpg').read_bytes()).decode('ascii')+"';")
js+=inline("const SHADE19='"+base64.b64encode((src/'signals19'/'signal-shade.bin').read_bytes()).decode('ascii')+"';")
from air19r.pack import compile_glb
from bake19r3.packet import collect
js+=inline('const OBO_R3='+json.dumps(collect(),separators=(',',':'))+';')
views=json.loads(Path('air19r/poses.json').read_bytes())
js+=inline('const TERMINAL_VIEWS='+json.dumps([[v['name'],v['camera']] for v in views],ensure_ascii=False)+';')
js+=inline('const INTERIOR19R='+json.dumps(compile_glb('air19r/studio/interior.glb'),separators=(',',':'))+';')
js+=inline("const K31AO=atob('"+base64.b64encode(Path('experience21/k31.ao').read_bytes()).decode()+"');")
for s in ['contact','surfaces','objects','geometry','lift18r/main','junction','traffic14','avenue15','street16','relief17r/data','relief17r/main','relief17r/poses','terrain','fleet','edge19','world','land18/banks','routes18/data','routes18/main','cuts18/main','land18/joints','land18/pavement','railwater17/main','rail011','bridges15','land18/seiryu','sites15','districts','stations011','clearance','streets','homes19','hokuei','front16','facades14','urban','detail','shops19','retail14','stores','obihiro','station16/east','station16/platform','station16/walk','concourse15','airport','air18/baked','air18/radiance','air18/finishes','air18/pier','air18/library','air18/design','air18/boardingAudio','air18/boarding','air18/gateHardware','air18/gateHall','air18/main','air18/link','cabin','vendor/addons160','engine17/visibility','engine16/light','engine16/post','engine16/loading','engine17/roads','engine17/city','engine17/programs18','engine17/main','address17/data','address17/main','address17/atlas','view','mobility17/motion','finder','station16/wickets','station16/audio','station16/led','station16/passage','station16/hall','seats19r2','ui','v20/cabin','v20/studio','v20/bus','v20/rail','v20/air','v20/road','v20/hub','engine17/entry']:
 # Keep the shader block at the line number used in the Edge captures.
 if s=='air18/baked':js+=inline(read(s+'.js')+'\n')
 elif (src/(s+'.js')).exists():js+=inline(read(s+'.js'))
 elif 'final' in sys.argv:raise ValueError(s)
 elif s=='rail011':js+=inline('const rail011=()=>{},bridge011=()=>false,roadElevation=ground;')
 elif s=='stores':js+=inline('const extraSkip=()=>false')
out=Path(os.getenv('OUT') or ('REAL-CITY-TOKACHI-0.2.1.html' if 'final'in sys.argv else 'test.html'))
out.write_bytes(html.replace('<!--scripts-->',js).replace('\n','\r\n').encode('utf8'))
print(out,out.stat().st_size)
