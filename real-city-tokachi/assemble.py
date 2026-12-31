from pathlib import Path
import sys,os,base64,json
os.chdir(Path(__file__).resolve().parent)
src=Path('src')
def read(name):return (src/name).read_text('utf8').lstrip('\ufeff')
def inline(js):return '<script>\n'+js.replace('</script','<\\/script')+'\n</script>\n'
html=read('index.html')
js=inline('/*\n'+read('vendor/LICENSE-three.txt')+'\n*/\n'+read('vendor/three.min.js'))
for d in ['osm','gsi','dem','soil','banks','art','use','shops','infra','hosts']:
 if (src/(d+'.json')).exists(): js+=inline('const '+d.upper()+'='+read(d+'.json')+';')
 elif 'final' in sys.argv:raise ValueError(d)
 else:js+=inline('const '+d.upper()+'=[];')
def encoded(name):
 return base64.b64encode((src/'fleet'/name).read_bytes()).decode('ascii')
fleet={'body':encoded('cars.bin'),'maps':[encoded(name) for name in ('cars.jpg','cars-look.jpg','cars-shade.jpg')]}
js+=inline('const FLEET_DATA='+json.dumps(fleet)+';')
stone=[base64.b64encode((src/'materials15'/(name+'.jpg')).read_bytes()).decode('ascii')
       for name in ('concrete','concrete-normal','ballast','ballast-normal')]
js+=inline('const STONE15='+json.dumps(stone)+';')
for s in ['contact','surfaces','objects','geometry','junction','traffic14','avenue15','street16','terrain','fleet','world','rail011','bridges15','sites15','districts','stations011','clearance','streets','hokuei','front16','facades14','urban','detail','retail14','stores','obihiro','station16/east','station16/platform','concourse15','airport','cabin','vendor/addons160','engine16/light','engine16/post','engine16/main','engine16/loading','view','finder','station16/wickets','station16/audio','station16/led','station16/passage','station16/hall','ui']:
 if (src/(s+'.js')).exists():js+=inline(read(s+'.js'))
 elif 'final' in sys.argv:raise ValueError(s)
 elif s=='rail011':js+=inline('const rail011=()=>{},bridge011=()=>false,roadElevation=ground;')
 elif s=='stores':js+=inline('const extraSkip=()=>false')
out=Path(os.getenv('OUT') or ('REAL-CITY-TOKACHI-0.1.6-open.html' if 'final'in sys.argv else 'test.html'))
out.write_bytes(html.replace('<!--scripts-->',js).replace('\n','\r\n').encode('utf8'))
print(out,out.stat().st_size)
