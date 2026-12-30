from pathlib import Path
import sys,os
os.chdir(Path(__file__).resolve().parent)
src=Path('src')
def read(name):
 # Restore the release's whitespace for byte-identical 0.1.2 builds.
 text=(src/name).read_text('utf8').lstrip('\ufeff')
 if name in {'airport.js','districts.js','geometry.js','obihiro.js','objects.js','rail011.js','stations011.js'}:
  text+='\n'
 if name=='stores.js':
  text=text.replace('1.51,metal);\n\n F.box(0,1.82','1.51,metal);\n \n F.box(0,1.82')
 return text
def inline(js):return '<script>\n'+js.replace('</script','<\\/script')+'\n</script>\n'
html=read('index.html')
js=inline('/*\n'+read('vendor/LICENSE-three.txt')+'\n*/\n'+read('vendor/three.min.js'))
for d in ['osm','gsi','dem','soil','banks','art','use','shops','infra','hosts']:
 if (src/(d+'.json')).exists(): js+=inline('const '+d.upper()+'='+read(d+'.json')+';')
 elif 'final' in sys.argv:raise ValueError(d)
 else:js+=inline('const '+d.upper()+'=[];')
for s in ['contact','surfaces','objects','geometry','terrain','world','rail011','districts','stations011','clearance','streets','hokuei','urban','detail','stores','obihiro','airport','cabin','view','finder','ui']:
 if (src/(s+'.js')).exists():js+=inline(read(s+'.js'))
 elif 'final' in sys.argv:raise ValueError(s)
 elif s=='rail011':js+=inline('const rail011=()=>{},bridge011=()=>false,roadElevation=ground;')
 elif s=='stores':js+=inline('const extraSkip=()=>false')
out=Path(os.getenv('OUT') or ('REAL-CITY-TOKACHI-0.1.2.html' if 'final'in sys.argv else 'test.html'))
out.write_bytes(html.replace('<!--scripts-->',js).replace('\n','\r\n').encode('utf8'))
print(out,out.stat().st_size)
