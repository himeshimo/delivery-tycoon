"""Noborito road bridge. Apply only to a fresh copy of the licensed 0.3.2 build."""
import json
import math
from pathlib import Path

# Fixed OSM topology. Keep every original node and add the omitted two-way link.
BRIDGE = 10806
MAINS = {16425:2402, 16487:2429, 16486:2428, 16484:2427, 16508:2432,
         10466:104, 10460:97, 10469:105, 10511:109}


def replace(s, old, new):
    if s.count(old) != 1:
        raise ValueError("Unexpected 0.3.2 bridge integration point: " + old)
    return s.replace(old, new)


def unpack(row):
    x = z = 0
    for dx, dz in zip(row[::2], row[1::2]):
        x += dx
        z += dz
        yield x / 10, z / 10


def compose(roads, traffic, bridges):
    """Resolve both ends in the original Nambu frame. Never change the track."""
    deck = roads[BRIDGE]
    if deck[6:] != [-96657,-73707,802,-670,1316,-1106]:
        raise ValueError('Unexpected Noborito centreline')
    for i,j in MAINS.items():
        edge = traffic['edges'][j]
        if roads[i][6:] != edge[7:] or str(j) in bridges['edges']:
            raise ValueError('Changed approach '+str(i))
    a,_,b = list(unpack(deck[6:]))[::-1]
    length = math.dist(a,b)
    ux,uz = (b[0]-a[0])/length,(b[1]-a[1])/length
    def line(ids):
        points=set()
        for i in ids:
            for x,z in unpack(roads[i][6:]):
                points.add(((x-a[0])*ux+(z-a[1])*uz,(x-a[0])*uz-(z-a[1])*ux))
        return sorted(points)
    def at(points, s):
        for (i,u),(j,v) in zip(points,points[1:]):
            if s <= j:
                return u+(v-u)*max(0,(s-i)/(j-i))
        return points[-1][1]
    left = line([16425,16487,BRIDGE,10466,10469,10511])
    right = line([16508,16484,16486,BRIDGE,10466,10460])
    # Longitudinal profile in metres. Keep the lower roads passable below the
    # rail approach and the branching surface streets near both abutments.
    profile = [(-161.75,24.08),(-137,25.2),(-105,26.35),(-65,27.45),(-30,28.0),
               (0,28.25),(75,29.0),(130,29.52),(158,29.60),(188,29.55),
               (235,29.08),(267,28.58),(277,28.30),(291,27.62),
               (319,26.02),(363,23.44),(384.55,22.195)]
    marks = sorted(set([s for s,h in profile] + [s for s,t in left+right
                        if -160 < s < 383 and abs(s)>1]))
    marks = [s for i,s in enumerate(marks) if not i or s-marks[i-1]>.5]
    pts,solid,flare,mesh = [],[],[],[]
    for first,last in zip(marks,marks[1:]):
        n=math.ceil((last-first)/4.5)
        for i in range(n+int(last==marks[-1])):
            s=first+(last-first)*i/n
            l,r=at(left,s),at(right,s)
            center=(l+r)/2
            x,z=a[0]+ux*s+uz*center,a[1]+uz*s-ux*center
            h=at(profile,s)
            if pts:
                solid.append(int(s < -125 or s>325))
                mesh.append(int(133 <= s <= 188))
            pts.extend(round(v,4) for v in (x,h,z))
            # Extra lane width at the two fan-outs. Keep a constant-width footway.
            spread=max(0,(l-r)/2-1.85)
            flare.append(round(spread + min(2.6,max(0,(-s-45)*.066)),3))
    chain = len(bridges['chains'])
    bridges['chains'].append(dict(name='登戸陸橋（津久井道）',width=7.4,lanes=2,
                                  oneway=0,walk=1.35,pts=pts,solid=solid,
                                  rcFlare=flare,rcFence=mesh))
    nodes=traffic['nodes']
    if nodes[94][:2] != deck[6:8] or nodes[1958][:2] != [round(a[0]*10),round(a[1]*10)]:
        raise ValueError("Noborito nodes moved")
    if any(set(row[:2]) == {94,1958} for row in traffic['edges']):
        raise ValueError("Bridge edge already exists")
    link=len(traffic['edges'])
    traffic['edges'].append([94,1958,*deck[:4],0,*deck[6:]])
    for j in [link,*MAINS.values()]:
        bridges['edges'][str(j)]=[chain,0]
    return chain


def integrate(d):
    app=Path(d)/'app'
    data=app/'data'
    def read(f):
        return (app/f).read_text(encoding='utf-8-sig')
    def write(f,body):
        (app/f).write_text(body,encoding='utf8',newline='\n')
    def load(f):
        return json.loads((data/f).read_text(encoding='utf-8-sig'))
    bridges,traffic,roads=map(load,['overpasses.json','traffic.json','roads.json'])
    cid=compose(roads['roads'],traffic,bridges)
    for f,obj in [('overpasses',bridges),('traffic',traffic)]:
        write('data/'+f+'.json',json.dumps(obj,ensure_ascii=False,separators=(',',':')))
    # Keep 032's ID-based changes before omitting only the obsolete ground paint.
    key='  alignPlaza(axis,buildings,roads,traffic);'
    gone=json.dumps(sorted([BRIDGE,*MAINS]))
    write('route.js',replace(read('route.js'),key,key+f"""
  const elevated=new Set({gone});
  roads.roads=roads.roads.filter((_,i)=>!elevated.has(i));"""))
    js=read('overpasses.js')
    # Physical envelopes at the diverging approaches are wider than the deck
    # centre. Keep height queries valid on the outbound edge of the outer lane.
    js=replace(js,'far = c.reach + 8, piece = { c, p, q };','''extra = c.rcFlare ? Math.max(c.rcFlare[i-1],c.rcFlare[i]) : 0,
            far = c.reach + 8 + extra, piece = { c,p,q,extra };''')
    js=replace(js,'for (const { c, p, q } of this.cells.get','for (const { c, p, q, extra } of this.cells.get')
    js=replace(js,'yield { c, away:','yield { c, extra, away:')
    js=replace(js,'best.c.reach + 3','best.c.reach + best.extra + 3')
    js=replace(js,'{ c, away } of this.#near(x, z)) if (away < c.reach + radius)',
               '{ c, away, extra } of this.#near(x, z)) if (away < c.reach + extra + radius)')
    js=replace(js,'    const { pts, solid } = c, floor =','''    if (c.rcFlare) {
      for (const p of [c.pts[0], c.pts.at(-1)]) p[1]=this.terrain.at(p[0],p[2])+GROUND+.025;
      return;
    }
    const { pts, solid } = c, floor =''')
    js=replace(js,'    const off = (i, d) => [pts[i][0] + dir[i][1] * d, pts[i][1], pts[i][2] - dir[i][0] * d], floor =','''    const off = (i, d) => {
      if (c.rcFlare) d+=Math.sign(d)*(c.rcFlare[i]*Math.min(1,Math.abs(d)/half)+
        (Math.abs(d)>half+.01 ? (d < 0 ? .65 : -.65) : 0));
      return [pts[i][0]+dir[i][1]*d,pts[i][1],pts[i][2]-dir[i][0]*d];
    }, floor =''')
    js=replace(js,'      if (!solid[i - 1]) {','''      if (c.rcFence?.[i-1]) for (const side of [1,-1]) {
        // Tall fall protection on the railway span only. Leave both lanes clear.
        const k=side*(reach+.12), at=off(i,k);
        for (const y of [1.40,1.72,2.04,2.36]) strip(k+.023,k-.023,y,y+.04,"#a2a9ad",true);
        for (let j=0;j<6;j++){
          const f=j/6, e=off(i-1,k);
          b.box(at[0]+(e[0]-at[0])*f,at[1]+(e[1]-at[1])*f+1.62,at[2]+(e[2]-at[2])*f,
            j ? .024 : .075,1.55,j ? .024 : .075,"#a2a9ad");
        }
      }
      if (!solid[i - 1]) {''')
    # Keep column heads clear even at the skew railway crossing.
    js=replace(js,'      if (solid[k0]) continue;', '''      if (solid[k0]) continue;
      if(c.rcFlare && Math.hypot(q[0]+9576.3,q[2]+7445.7)<16) continue;''')
    write('overpasses.js',js)
    # Existing map and camera stay responsible for controls; use the bridge level
    # when the road is selected, without raising the ground under railway users.
    js=read('views-map.js')
    js=replace(js,'    return best\n  }','''    const bridge=r.streetcars.overpasses.chains.find(c=>c.rcFlare)
    if(bridge)for(let i=1;i<bridge.pts.length;i++){
      const [a,h,b]=bridge.pts[i-1],[u,k,v]=bridge.pts[i],dx=u-a,dz=v-b
      const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
      const px=a+t*dx,pz=b+t*dz,d=Math.hypot(x-px,z-pz)
      if(d<limit||d<bridge.half&&best?.bridge!==true){
        limit=d
        best={x:px,z:pz,distance:d,yaw:Math.atan2(dx,dz),bridge:true,
              lift:h+t*(k-h)-r.terrain.at(px,pz)+.1}
      }
    }
    return best
  }''')
    js=replace(js,"'road',x,z,yaw,.1,-.42]","'road',x,z,yaw,.1,active.road.lift??-.42]")
    write('views-map.js',js)
    return cid
