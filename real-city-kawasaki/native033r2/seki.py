"""Seki only. Join the lane ends in the road material, including the deck joint."""
import json, math
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'work/native033/vendor'))
import numpy as np
import shapely as g
from shapely.affinity import rotate

CENTER = np.array([-7089., -6389.5])
# Route chain, first crosswalk in decimetres, splice station (m) on the legacy stripe.
# The axis on each arm points outwards. Negative lateral offsets are incoming.
ARMS = [
    (476, -71015, -64047, 39.5),
    (1474, -70786, -63763, 34.),
    (529, -70756, -63939, 39.),
    (530, -71028, -63853, 25.),
]


def load(d, name):
    return json.loads((Path(d)/'app/data'/(name+'.json')).read_bytes())


def apply(d):
    # Keep all crossing data for signs, queues and routing. Only skip the old
    # height-offset ribbons at these four points to avoid painting them twice.
    f = Path(d)/'app/ground.js'
    if ROOT/'work/native033r/fused' in f.resolve().parents:
        raise ValueError('Preserve R')
    before = f.read_text('utf8')
    anchor = 'for (const [x, z, turn, w, oneway, rcIncoming] of zebras) {'
    guard = ' || '.join(f'(x==={x} && z==={z})' for _, x, z, _ in ARMS)
    assert before.count(anchor) == 1 and guard not in before
    f.write_text(before.replace(anchor, anchor+'\n      if (rcIncoming && ('+guard+')) continue;'),
                 encoding='utf8', newline='\n')


def stroke(points, width=.15):
    return g.LineString(points).buffer(width*.5, cap_style='flat', join_style='mitre')


def shared_arrow(at, station, axis):
    # One shared approach lane. Never draw a turn-only arrow on a through path.
    def p(u, v):
        return at(station-u, axis+v)
    def shape(*pts):
        return g.Polygon([p(*v) for v in pts])
    shaft = shape((-2.15,-.096),(1.08,-.096),(.87,-.345),(2.36,0),
                  (.87,.345),(1.08,.096),(-2.15,.096))
    arms = [shaft]
    for sign in (-1,1):
        arms.append(shape((-.92,0),(-.24,.67*sign),(-.52,.70*sign),
                          (.38,1.08*sign),(.17,.46*sign),(.01,.59*sign),(-.57,0)))
    return g.union_all(arms)


def patterns(d):
    t = load(d, 'traffic')
    records = {(x,z):[angle,w] for x,z,angle,w,*r in load(d,'roads')['zebras'] if r==[0,1]}
    deck = load(d, 'overpasses')['chains'][8]
    assert deck['lanes']==2 and deck['name']=='府中街道バイパス'
    pts = np.array(deck['pts']).reshape(-1,3)[:,[0,2]]
    # First 6 segments form a constant-width, two-way approach.
    assert np.allclose(np.array(deck['rcScale'][:7])*deck['width']/2,4.8)
    assert t['signals'][57][5][0]=='堰'
    masks, paint, crossings, stops, arrows = [], [], [], [], []
    for i,(edge,x,z,reach) in enumerate(ARMS):
        turn,width = records[x,z]
        u = np.array([math.sin(turn*.001),math.cos(turn*.001)])
        v = np.array([u[1],-u[0]])
        midpoint = np.array([x,z])/10-CENTER
        cross = midpoint@u
        road = t['edges'][edge]
        assert road[2:6]==[2,74,2,0] and width==(96 if i==3 else 74)
        knots = np.cumsum(np.array(road[7:]).reshape(-1,2),axis=0)/10-CENTER
        if i==3:
            # Continue exactly to and through the bridge end, avoiding a kink at node 479.
            knots = np.vstack([knots[:2],pts[:3]-CENTER])
        stations = knots@u
        idx = stations.argsort()
        offsets = knots@v
        def at(s,offset=0):
            shift = np.interp(s,stations[idx],offsets[idx])
            return CENTER+s*u+(shift+offset)*v
        if i!=3:
            # Shader centrelines read from the R network at the splice stations
            # differ slightly from the native path. Match them at the outer cut.
            last = (1.57,.35,.17)[i]
            lead = float(np.interp(reach-5,stations[idx],offsets[idx]))
            stations = np.r_[stations[stations<reach-5], reach-5, reach]
            offsets = np.r_[offsets[knots@u<reach-5], lead, last]
            idx = stations.argsort()
        assert abs((at(cross)-CENTER)@v-midpoint@v)<.08
        shoulder = 3.5 if i==3 else 3.25
        # Anchor all three strokes at each traffic-polyline bend and extend
        # slightly past the mask edge so that the unmodified lane takes over.
        def line(start,end,offset,thick=.15):
            knots = sorted([float(q) for q in stations if start<q<end])
            return stroke([at(s,offset) for s in [start,*knots,end]],thick)
        masks.append(line(cross-2.6, reach, 0, width/10+1.0))
        paint.append(line(cross+3.78,reach+.2,0))
        for j in (-1,1):
            paint.append(line(cross+1.93,reach+.2,shoulder*j))
        # Width 45 cm, pitch 90 cm. Stop only the incoming lane at the
        # actual simulated queue, 4 m outside the centre of the zebra.
        count = 10 if i==3 else 8
        bars = [stroke([at(cross-1.65,k*.9),at(cross+1.65,k*.9)],.45)
                for k in np.arange(count)-(count-1)/2]
        crossings.append(g.union_all(bars))
        stops.append(stroke([at(cross+4,-shoulder),at(cross+4,0)],.44))
        if i in (0,1):
            arrows.append(shared_arrow(at,cross+9.4,-1.85))

    delta = pts[1]-pts[0]
    unit = delta/np.linalg.norm(delta)
    side = np.array([unit[1],-unit[0]])
    def bridge(s,h):
        return pts[0]+unit*s+side*h
    # Ground and overpass can overlap in plan. Their texture masks cannot be shared.
    # A cut skewed by 0.6 degrees keeps the atlas texels from aliasing
    # three parallel 15 cm lines. Only the mask turns, never the paint.
    deck_mask = rotate(stroke([bridge(-1,0),bridge(14,0)],9.85),.6)
    deck_white = g.union_all([stroke([bridge(-1,k),bridge(15,k)]) for k in (0,-3.5,3.5)])
    # A narrow taper in the two verges, keeping all hatching off the two live lanes.
    tapers = []
    for sign in (1,-1):
        def point(s,o):
            return bridge(s,(3.50+o)*sign)
        taper = g.Polygon([point(-5.1,0),point(-5.1,.93),point(3,.93),point(11,0)])
        outline = stroke([point(-5.1,.93),point(3,.93),point(11,0)],.14)
        bars = [stroke([point(s,.0),point(s+sign*.98,1)],.28).intersection(taper)
                for s in np.arange(-5,10,1.6)]
        tapers.append(g.union_all([outline,*bars]))
    ground_mask = g.union_all(masks)
    hatches = g.union_all(tapers)
    white = g.union_all(paint+crossings+stops+arrows+[hatches])
    return [('ground',ground_mask,white.intersection(ground_mask)),
            ('deck',deck_mask,deck_white.union(hatches).intersection(deck_mask))], (crossings,stops,arrows,hatches)


def markings(d):
    return patterns(d)[0]
