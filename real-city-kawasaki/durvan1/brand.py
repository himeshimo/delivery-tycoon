"""Apply the Kawasaki identity pass to an already staged private OR Pages city."""
from pathlib import Path
from hashlib import sha256
import argparse
import shutil
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape

PRIVATE = 'e53cb9d2234520931c0b706f1267ce7b205a3971ca36398032e0e9d2ef73f93a'
APPROVAL = 'f50f411436ae4ba5d4ddc4dd33800048ff4f94b9066e833f3b2b2dbe7c908beb'
WEB = 'f9cba222141f3c8e220e5d91892c9064f663fa2d0fd9f24c96e74928922c4ba3'


def replace(path, old, new):
    text = path.read_text(encoding='utf8')
    if new in text:
        return
    if text.count(old) != 1:
        raise ValueError(f'Unexpected source in {path} at {old[:42]}')
    path.write_bytes(text.replace(old, new).encode('utf8'))


# Original identification lettering, no vector outlines or downloaded artwork.
# Bake rail coordinates before markCars computes the spot attribute.
LABEL = """
function rcLettering(T, name, ink, ratio=5, italic=false){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=Math.round(512/ratio)
  const g=canvas.getContext('2d')
  g.textAlign='center'
  g.textBaseline='middle'
  g.font=(italic?'italic ':'')+'bold '+Math.floor(canvas.height*.84)+'px Arial, sans-serif'
  g.fillStyle=ink
  g.fillText(name,256,canvas.height*.52,492)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const mat=new T.MeshStandardMaterial({map,alphaTest:.34,roughness:.46,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  mat.name='rc-lettering-'+name
  return mat
}
"""

TRAIN = LABEL + """
function rcRailNames(root, fleet){
  const jr=fleet==='e233'||fleet==='e235'
  if(!jr && fleet!=='odakyu')return
  const mat=rcLettering(THREE,jr?'JR':'odakyu',jr?'#195237':'#145c99',jr?1.6:3.6,true)
  for(const end of [1,6]){
    const car=root.getObjectByName('Car'+end)
    if(!car)continue
    for(const side of [-1,1]){
      const geometry=new THREE.PlaneGeometry(jr?.38:.65,jr?.24:.18)
      geometry.rotateY(side*Math.PI/2)
      // The rear cab already has a half-turn. Follow the tapered lower shell.
      geometry.rotateZ(-side*(jr?.134:.01))
      geometry.translate(side*(jr?1.451:1.39),1.345,8.25)
      const label=new THREE.Mesh(geometry,mat)
      label.name='Operator '+fleet
      car.add(label)
    }
  }
}
"""

BIKE = LABEL + """
function rcBikeNames(root){
  const pcx=rcLettering(T,'PCX','#edf2f7',5,true)
  const honda=rcLettering(T,'HONDA','#f6f4ed',5)
  function mount(node,mat,w,h,x,y,z,rotation){
    if(!node)throw Error('Missing PCX badge mount')
    const plate=new T.Mesh(new T.PlaneGeometry(w,h),mat)
    plate.name='BadgeText-'+mat.name
    plate.position.set(x,y,z)
    plate.quaternion.set(...rotation).normalize()
    plate.userData.control=true
    node.add(plate)
  }
  const body=root.getObjectByName('Bodywork')
  for(const side of [-1,1])mount(body,pcx,.159,.031,side*.214,.752,.558,[-.05263,side*.70515,-side*.05263,.70515])
  mount(body,honda,.076,.016,0,.813,-.714,[0,.927734,.373241,0])
  mount(root.getObjectByName('PlateTail').parent,honda,.07,.014,0,.6717,.895,[-.13954,0,0,.99022])
  mount(root.getObjectByName('DashFrame'),pcx,.029,.005,0,-.0303,.0006,[0,0,0,1])
}
"""

BUS = LABEL + """
function rcBusName(T,root){
  const mat=rcLettering(T,'川崎市バス','#174a75',6)
  for(const side of [-1,1]){
    const placard=new T.Mesh(new T.PlaneGeometry(1.15,.18),mat)
    placard.position.set(side*1.148,.70,-1.25)
    placard.rotation.y=side*Math.PI/2
    root.add(placard)
  }
}
"""

# Pages only. Original text, colour fields and secondary lettering.
PALETTE = {
    'familymart': ('fff', '036db7', '009958', '006ebc'),
    'lawson': ('036bb2', 'fff', 'fff', 'e7495e'),
    'seven': ('fffaf2', '006957', 'ed8727', 'd13324'),
    'arches': ('ac1b22', 'ffdc61', '731820', 'ffce47'),
    'yoshinoya': ('ff8815', '151516', 'fff', '151516'),
    'sukiya': ('ca252b', 'fff', 'fff', 'fbc34a'),
    'gusto': ('c12838', 'fff', 'a92036', 'ffe890'),
    'life': ('f7f4e9', 'd3332c', '19854a', 'f78c2d'),
    'atre': ('f8f3ea', '59483f', 'bfb29a', '887061'),
    'lefront': ('172f49', 'fff', 'eb6b3b', '548caa'),
    'seijo': ('751d2c', 'f5ead2', 'e9cd8e', 'e9cd8e'),
    'gu': ('0e4a98', 'ffdc24', '004190', 'ffdc24'),
    'hm': ('fff', 'ce1628', 'fff', 'c81827'),
    'zara': ('fff', '151515', 'fff', '151515'),
    'kumon': ('87cef4', '171d32', 'fff', '1d527e'),
    'toshiba': ('fff', 'd92831', 'fff', 'd92831'),
    'post': ('c13222', 'fff', 'b42013', 'f59b5b'),
    'yucho': ('198542', 'fff', '8ec344', 'ececbc'),
    'mybasket': ('992a36', 'fff9de', 'eb9950', 'efc277'),
    'smbc': ('034837', 'fff', 'b1ce37', '67953f'),
    'mizuho': ('102b72', 'fff', '102b72', 'd8334d'),
    'mufg': ('d52e31', 'fff', 'fff', 'b91d1b'),
    'hamagin': ('fff', '184287', '184287', '63b7cb'),
    'resona': ('fff', '138965', '99c546', '188d6b'),
    'kiraboshi': ('10295d', 'fff', 'c49f61', 'cfcebf'),
    'aeonbank': ('fef6fa', 'a22370', 'fef6fa', 'a22370'),
    'kawashin': ('fff', '1b7157', '188064', '98c649'),
    'kitchen': ('f2e9d9', '941e23', 'd64d27', '6f2922'),
    'montbell': ('f3f2e8', '19437d', '4189c1', '20447b'),
    'xebio': ('143063', 'fff', '143063', '79b6dc'),
    'nishimatsuya': ('fff', 'ef573e', 'f18c35', 'eba846'),
    'johnan': ('fff', '173f82', '96acbc', '173f82'),
    'yodobashi': ('fff', '241d19', 'cd2419', 'cd2419'),
}
ALIASES = {
    'lawson-can':'lawson', 'lawson_band':'lawson', 'sevenbank':'seven',
    'post_name':'post','post_side':'post','mybasket_sign':'mybasket','mybasket_letters':'mybasket',
    'kawashin_roof':'kawashin','kawashin_canopy':'kawashin','kawasaki_shinkin_sign':'kawashin',
    'kitchen_origin_front':'kitchen','kitchen_origin_sign':'kitchen','smbc_front':'smbc',
    'yucho_hanging_sign':'yucho', 'toshiba_wall':'toshiba',
}
SUB = {'post':'JAPAN POST', 'yoshinoya':'YOSHINOYA', 'life':'LIFE', 'sukiya':'SUKIYA',
       'mybasket':'my basket', 'yucho':'JP BANK', 'smbc':'SMBC', 'atre':'atré', 'lefront':'LE FRONT',
       'mizuho':'MIZUHO', 'mufg':'MUFG', 'toshiba':'TOSHIBA', 'seven':'7-ELEVEN'}


def typ(x,y,w,h,text,ink,weight=700):
    return (f'<text x="{x}" y="{y}" fill="#{ink}" font-weight="{weight}" font-size="{h}" '
            f'textLength="{w}" lengthAdjust="spacingAndGlyphs">{escape(text)}</text>')


def write_svg(path,w,h,body):
    svg=(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" '
         f'font-family="Arial, Meiryo, sans-serif" text-anchor="middle">{body}</svg>\n')
    ET.fromstring(svg)
    path.write_bytes(svg.encode('utf8'))


def store(path):
    key=ALIASES.get(path.stem,path.stem)
    bg,ink,top,bottom=PALETTE[key]
    svg=ET.parse(path).getroot()
    w,h=map(int,[svg.get('width'),svg.get('height')])
    name=svg.find('{*}text').text
    if not name or w<h:
        return False
    def band(a,b,c):
        return f'<rect y="{a*h}" width="{w}" height="{b*h}" fill="#{c}"/>'
    body=band(0,1,bg)+band(0,.115,top)+band(.89,.11,bottom)
    if key=='seven':
        body+=band(.811,.06,ink)
    sub=SUB.get(key)
    if sub and sub!=name and w/h<6:
        body+=typ(w/2,.575*h,min(w*.84,len(name)*h*.405),h*.435,name,ink)
        body+=typ(w/2,.781*h,min(w*.65,len(sub)*h*.117),h*.155,sub,ink)
    else:
        body+=typ(w/2,.686*h,min(w*.86,len(name)*h*.525),h*.526,name,ink)
    write_svg(path,w,h,body)
    return True


def stations(directory):
    def board(name,body):
        path=directory/(name+'.svg')
        src=ET.parse(path).getroot()
        write_svg(path,src.get('width'),src.get('height'),body)
    for name in ['odYuen','odNorth']:
        board(name,typ(199,243,340,117,'小田急','161719')+
              typ(1690,256,2430,276,'向ヶ丘遊園駅','141619')+
              typ(1690,379,1850,104,'Mukogaoka-yuen Station','161819',600))
    board('odBlue','<path fill="#039de1" d="M0 0H3210V600H0Z"/><path fill="#64cff4" d="M0 0H1420Q1350 380 1100 600H0Z"/>'
          '<path fill="#fffdf8" d="M0 0H1300Q1080 470 604 600H0Z"/>'+
          typ(527,307,764,200,'小田急','15579b')+typ(527,433,557,94,'odakyu','15579b')+
          typ(2230,317,1340,260,'登 戸 駅','fff')+typ(2120,498,1130,119,'Noborito Station','fff',500))
    board('odGlass','<rect width="100%" height="100%" fill="#f8fbfc"/>'+
          typ(590,354,835,208,'小田急','255da8')+typ(590,511,594,111,'odakyu','2775b8')+
          typ(1848,383,1290,361,'登 戸 駅','181a1d')+typ(1850,571,1240,139,'Noborito Station','191b21',500))
    board('jrWall',typ(431,390,764,453,'JR','006247',900)+typ(436,549,690,127,'JR東日本','006247')+
          typ(1520,334,1160,343,'登戸駅','fffaf2')+typ(1798,535,1760,174,'Noborito Station','fffaf2'))
    petals=''.join(f'<g transform="translate({x} {y}) scale({s})">'+
                   ''.join(f'<ellipse ry="14" rx="8" cy="-12" transform="rotate({angle})" fill="#fff3f8"/>'
                           for angle in range(0,360,72))+'</g>'
                   for x,y,s in [(65,327,.7),(132,359,1.12),(193,336,.64),(255,355,.96),(362,385,.8),(496,376,.9)])
    board('jrGableBase','<path fill="#f8fafa" d="M0 278L1280 0L2560 278V448H0Z"/>'+
          ''.join(f'<g transform="translate({x} 0) scale({sign} 1)"><path fill="#f6e751" d="M0 278L663 134V448H0Z"/>'
                  '<path fill="#f0a358" d="M0 323L663 342V448H0Z"/><path fill="#893d33" d="M0 409H663V448H0Z"/>'+
                  petals+'</g>' for x,sign in [(0,1),(2560,-1)]))
    board('jrGableType',typ(888,311,249,190,'JR','33834a',900)+typ(887,370,207,48,'JR東日本','33834a')+
          typ(1394,280,644,140,'宿河原駅','131720')+typ(1482,374,817,76,'Shukugawara Station','131720'))

SHOP_CANVAS = """
 function paint(c,key,w,h){
  const id=key.replace(/Mark$/,''),style=specs[id]
  if(!style)return false
  const [name,bg,fg,top,bottom]=style
  c.save()
  const band=(ink,y,span)=>{c.fillStyle=ink;c.fillRect(0,h*y,w,h*span)}
  band(bg,0,1)
  band(top||fg,0,top?.13:.045)
  band(bottom||fg,bottom?.87:.955,bottom?.13:.045)
  if(id==='seven')band('#d1342d',.793,.061)
  c.fillStyle=fg
  c.textAlign='center';c.textBaseline='middle'
  const sub=({yoshi:'YOSHINOYA',life:'LIFE',matsu:'MATSUYA',gusto:'GUSTO'})[id]
  c.font='bold '+Math.min((sub?.53:.63)*h,1.44*w/name.length)+'px Arial,sans-serif'
  c.fillText(name,w/2,h*(sub?.39:.49),w*.9)
  if(sub){c.font='bold '+(.165*h)+'px Arial,sans-serif';c.fillText(sub,w/2,h*.765,w*.73)}
  c.restore()
  return true
 }
"""


def apply(city, public):
    app=Path(city)/'app'
    bike=app/'vehicle'/'PCX-125.glb'
    digest=sha256(bike.read_bytes()).hexdigest()
    if digest not in ((WEB,) if public else (PRIVATE,APPROVAL)):
        raise ValueError(f'Wrong PCX variant for the selected package, SHA-256 {digest}')
    if not public and (app/'boards/odNorth.svg').is_file():
        raise ValueError('Personal mode requires the private station asset layout')
    if public and not (app/'boards/odNorth.svg').is_file():
        raise ValueError('Pages mode requires the approved public board directory')
    main=app/'main.js'
    replace(main,'async function dressTrains(gltf) {', TRAIN+'\nasync function dressTrains(gltf) {')
    replace(main,'  tune(train);','  rcRailNames(train,"e233");\n  tune(train);')
    replace(main,'    tune(train, ride.stock);','    rcRailNames(train, ride.fleet);\n    tune(train, ride.stock);')
    bus=app/'plaza-vehicles.js'
    replace(bus,' function model(T,bus){',BUS+'\n function model(T,bus){')
    replace(bus,'  return root\n','  if(bus)rcBusName(T,root)\n  return root\n')
    if not public and digest==PRIVATE:
        original=Path(__file__).resolve().parents[5]/'outputs/VEHICLE-STUDIO-0.3-Approval/original/VEHICLE-STUDIO-0.3/assets/PCX-125.glb'
        if original.is_file() and sha256(original.read_bytes()).hexdigest()==APPROVAL:
            shutil.copyfile(original,bike)
            digest=APPROVAL
    if digest!=APPROVAL:
        script=app/'vehicle/pcx.js'
        replace(script,'export async function loadPCX(){',BIKE+'\nexport async function loadPCX(){')
        hook='  const studio=VehicleLibrary.fromGLB(gltf)'
        replace(script,hook,hook+'\n  rcBikeNames(studio.model)')
    print('PCX identifiers:', 'local Studio badges' if digest==APPROVAL else 'original text', digest)
    if public:
        stations(app/'boards')
        logos=list((app/'logos').glob('*.svg'))
        signs=[app/'signs'/(k+'.svg') for k in ALIASES if (app/'signs'/(k+'.svg')).is_file()]
        changed=sum(store(path) for path in logos+signs if ALIASES.get(path.stem,path.stem) in PALETTE)
        print('Pages signs:',changed,'shop textures and 7 station textures')
        script=app/'rc-shops.js'
        src=script.read_text(encoding='utf8')
        old=src[src.index(' function paint(c,key,w,h){'):src.index(' function stationKey(')]
        replace(script,old,SHOP_CANVAS.lstrip('\n'))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('city',type=Path)
    mode=parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--public',action='store_true')
    mode.add_argument('--personal',action='store_true')
    args=parser.parse_args()
    apply(args.city,args.public)
